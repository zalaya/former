import { describe, expect, expectTypeOf, it } from 'vitest'
import { createForm } from '@/index'

describe('form state', () => {
  it('tracks field dirty and touched state and clears touched state on reset', () => {
    const form = createForm({
      fields: {
        firstName: { initialValue: '' },
        lastName: { initialValue: '' }
      }
    })

    expect(form.getState().fields.firstName).toEqual({
      touched: false,
      dirty: false,
      visible: true
    })
    form.setValue('firstName', 'Ada')
    form.touch('lastName')

    expect(form.getState().fields.firstName).toEqual({
      touched: false,
      dirty: true,
      visible: true
    })
    expect(form.getState().fields.lastName).toEqual({
      touched: true,
      dirty: false,
      visible: true
    })
    expect(form.getState().dirty).toBe(true)

    form.reset()

    expect(form.getState().fields.firstName).toEqual({
      touched: false,
      dirty: false,
      visible: true
    })
    expect(form.getState().fields.lastName).toEqual({
      touched: false,
      dirty: false,
      visible: true
    })
  })

  it('validates the full form on blur only when enabled', async () => {
    let validations = 0
    const form = createForm({
      fields: { email: { initialValue: '' } },
      validateOnBlur: true,
      validation: () => {
        validations++
        return { issues: [{ message: 'Required', path: [{ key: 'email' }] }] }
      }
    })

    const result = await form.blur('email')

    expect(result).toEqual({
      status: 'invalid',
      issues: [{ message: 'Required', path: [{ key: 'email' }] }]
    })
    expect(validations).toBe(1)
    expect(form.getState().fields.email.touched).toBe(true)
  })

  it('supports combined blur and change validation triggers', async () => {
    let validations = 0
    const form = createForm({
      fields: { email: { initialValue: '' } },
      validateOn: ['change', 'blur'],
      validation: (values) => {
        validations++
        return values.email
          ? { value: values }
          : { issues: [{ message: 'Required', path: [{ key: 'email' }] }] }
      }
    })

    const update = form.setValue('email', 'ada@example.com')
    expect(form.getValue('email')).toBe('ada@example.com')
    expect(await update).toEqual({ status: 'valid', value: { email: 'ada@example.com' } })
    expect(validations).toBe(1)

    await form.blur('email')
    expect(validations).toBe(2)
  })

  it('keeps change validation manual when only blur is selected', async () => {
    let validations = 0
    const form = createForm({
      fields: { email: { initialValue: '' } },
      validateOn: ['blur'],
      validateOnBlur: false,
      validation: () => {
        validations++
        return { value: { email: '' } }
      }
    })

    await form.setValue('email', 'ada@example.com')
    expect(validations).toBe(0)
    await form.blur('email')
    expect(validations).toBe(1)
  })

  it('validates the whole schema when validating one field and touches only that field', async () => {
    const form = createForm({
      fields: {
        email: { initialValue: '' },
        password: { initialValue: '' }
      },
      validation: () => ({
        issues: [
          { message: 'Email is required', path: [{ key: 'email' }] },
          { message: 'Password is required', path: [{ key: 'password' }] },
          { message: 'Account details are incomplete' }
        ]
      })
    })

    await expect(form.validateField('email')).resolves.toMatchObject({
      status: 'invalid'
    })
    expect(form.getState().fields.email.touched).toBe(true)
    expect(form.getState().fields.password.touched).toBe(false)
    expect(form.getState().validation.fieldErrors).toEqual({
      email: ['Email is required'],
      password: ['Password is required']
    })
    expect(form.getState().validation.formErrors).toEqual(['Account details are incomplete'])
    expect(form.field('email').state.showError).toBe(true)
    expect(form.field('password').state.showError).toBe(false)
  })

  it('returns automatic provider failures through the value-update promise', async () => {
    const providerError = new Error('provider failed')
    const form = createForm({
      fields: { email: { initialValue: '' } },
      validateOn: ['change'],
      validation: () => {
        throw providerError
      }
    })

    await expect(form.setValue('email', 'ada@example.com')).rejects.toBe(providerError)
    expect(form.getValue('email')).toBe('ada@example.com')
    expect(form.getState().validation.status).toBe('idle')
  })

  it('marks an older automatic validation stale when a newer value is set', async () => {
    let resolveFirst!: (result: { value: { email: string } }) => void
    let validations = 0
    const form = createForm({
      fields: { email: { initialValue: '' } },
      validateOn: ['change'],
      validation: (values) => {
        validations++
        if (validations === 1) {
          return new Promise<{ value: { email: string } }>((resolve) => {
            resolveFirst = resolve
          })
        }

        return { value: values }
      }
    })

    const first = form.setValue('email', 'first@example.com')
    const second = form.setValue('email', 'second@example.com')

    await expect(second).resolves.toEqual({
      status: 'valid',
      value: { email: 'second@example.com' }
    })
    resolveFirst({ value: { email: 'first@example.com' } })
    await expect(first).resolves.toEqual({ status: 'stale' })
    expect(form.getState().validation.status).toBe('valid')
  })

  it('does not revalidate unchanged values', async () => {
    let validations = 0
    const form = createForm({
      fields: { email: { initialValue: '' } },
      validateOn: ['change'],
      validation: () => {
        validations++
        return { value: { email: '' } }
      }
    })

    await form.setValue('email', '')
    expect(validations).toBe(0)
    await form.setValues({})
    expect(validations).toBe(0)
  })

  it('updates field visibility from current values without dropping field state', async () => {
    const form = createForm({
      fields: {
        accountType: { initialValue: 'personal', allowedValues: ['personal', 'business'] },
        company: { initialValue: '' }
      },
      fieldVisibility: {
        company: (values) => values.accountType === 'business'
      }
    })

    form.touch('company')
    await form.setValue('company', 'Former')
    expect(form.getState().fields.company).toEqual({
      touched: true,
      dirty: true,
      visible: false
    })

    await form.setValue('accountType', 'business')
    expect(form.getState().fields.company.visible).toBe(true)
    expect(form.getValue('company')).toBe('Former')

    await form.setValue('accountType', 'personal')
    expect(form.getState().fields.company).toEqual({
      touched: true,
      dirty: true,
      visible: false
    })
  })

  it('supports typed dotted paths over nested field groups', async () => {
    const form = createForm({
      fields: {
        profile: {
          fields: {
            email: { initialValue: '' },
            accountType: { initialValue: 'personal', allowedValues: ['personal', 'business'] }
          }
        }
      },
      fieldVisibility: {
        'profile.email': (values) => values.profile.accountType === 'business'
      },
      validation: (values) =>
        values.profile.email.includes('@')
          ? { value: values }
          : {
              issues: [{ message: 'Enter an email', path: [{ key: 'profile' }, { key: 'email' }] }]
            }
    })

    expectTypeOf(form.getValue('profile.email')).toEqualTypeOf<string>()
    expectTypeOf(form.field('profile.email').state.value).toEqualTypeOf<string>()
    expect(form.getValues()).toEqual({
      profile: { email: '', accountType: 'personal' }
    })
    expect(form.getState().fields['profile.email'].visible).toBe(false)

    await expect(form.validateField('profile.email')).resolves.toMatchObject({
      status: 'invalid'
    })
    expect(form.getState().validation.fieldErrors['profile.email']).toEqual(['Enter an email'])
    expect(form.field('profile.email').state.error).toBe('Enter an email')

    await form.setValues({ profile: { email: 'ada@example.com' } })
    expect(form.getValue('profile.email')).toBe('ada@example.com')
    expect(form.getState().fields['profile.email'].visible).toBe(false)
    await form.setValue('profile.accountType', 'business')
    expect(form.getState().fields['profile.email'].visible).toBe(true)

    form.setServerErrors({
      fieldErrors: { 'profile.email': ['Already registered'] }
    })
    expect(form.field('profile.email').state.serverError).toBe('Already registered')
    await form.setValue('profile.email', 'grace@example.com')
    expect(form.getState().serverErrors.fieldErrors['profile.email']).toBeUndefined()
  })

  it('keeps server errors separate and clears them after any value change', async () => {
    const form = createForm({
      fields: { email: { initialValue: '' }, password: { initialValue: '' } }
    })

    form.setServerErrors({
      fieldErrors: { email: ['Already registered'] },
      formErrors: ['Try again later']
    })

    expect(form.getState().validation.fieldErrors).toEqual({})
    expect(form.getState().serverErrors).toEqual({
      fieldErrors: { email: ['Already registered'] },
      formErrors: ['Try again later']
    })
    expect(form.field('email').state.serverError).toBe('Already registered')
    expect(form.field('email').state.showError).toBe(true)

    form.clearServerErrors('email')
    expect(form.getState().serverErrors.fieldErrors).toEqual({})
    expect(form.getState().serverErrors.formErrors).toEqual(['Try again later'])

    form.setServerErrors({
      fieldErrors: { email: ['Already registered'] },
      formErrors: ['Try again later']
    })
    await form.setValue('password', 'secret')
    expect(form.getState().serverErrors).toEqual({
      fieldErrors: {},
      formErrors: []
    })
  })

  it('initializes asynchronously, replaces edits, and uses loaded values as the reset baseline', async () => {
    let resolve!: (values: { email: string }) => void
    const form = createForm({ fields: { email: { initialValue: 'default' } } })
    const snapshots: string[] = []
    form.subscribe((snapshot) => snapshots.push(snapshot.initialization.status))

    const pending = form.initialize(
      () =>
        new Promise<{ email: string }>((done) => {
          resolve = done
        })
    )
    expect(form.getState().initialization.status).toBe('loading')
    await form.setValue('email', 'edited while loading')
    resolve({ email: 'loaded' })

    await expect(pending).resolves.toEqual({ status: 'initialized' })
    expect(form.getValues()).toEqual({ email: 'loaded' })
    expect(form.getState().initialization.status).toBe('ready')

    await form.setValue('email', 'changed after load')
    form.reset()
    expect(form.getValues()).toEqual({ email: 'loaded' })
    expect(snapshots).toContain('loading')
    expect(snapshots).toContain('ready')
  })

  it('retains existing values and exposes loader errors', async () => {
    const loaderError = new Error('load failed')
    const form = createForm({ fields: { email: { initialValue: 'default' } } })

    await expect(form.initialize(() => Promise.reject(loaderError))).rejects.toBe(loaderError)
    expect(form.getValue('email')).toBe('default')
    expect(form.getState().initialization).toEqual({
      status: 'error',
      error: loaderError
    })
  })

  it('ignores stale initialization results and cancels pending initialization on reset', async () => {
    let resolveFirst!: (values: { email: string }) => void
    const form = createForm({ fields: { email: { initialValue: 'default' } } })
    const first = form.initialize(
      () =>
        new Promise<{ email: string }>((resolve) => {
          resolveFirst = resolve
        })
    )
    await expect(form.initialize(() => ({ email: 'latest' }))).resolves.toEqual({
      status: 'initialized'
    })
    resolveFirst({ email: 'stale' })
    await expect(first).resolves.toEqual({ status: 'stale' })
    expect(form.getValue('email')).toBe('latest')

    let resolvePending!: (values: { email: string }) => void
    const pending = form.initialize(
      () =>
        new Promise<{ email: string }>((resolve) => {
          resolvePending = resolve
        })
    )
    form.reset()
    resolvePending({ email: 'ignored' })
    await expect(pending).resolves.toEqual({ status: 'stale' })
    expect(form.getValue('email')).toBe('latest')
    expect(form.getState().initialization.status).toBe('idle')
  })

  it('marks a field touched on blur without validating by default', async () => {
    const form = createForm({ fields: { email: { initialValue: '' } } })

    expect(await form.blur('email')).toBeUndefined()
    expect(form.getState().fields.email.touched).toBe(true)
    expect(form.getState().validation.status).toBe('idle')
  })

  it('provides a field controller with live value and display-ready errors', async () => {
    const form = createForm({
      fields: { email: { initialValue: '' } },
      validation: () => ({
        issues: [{ message: 'Enter an email', path: [{ key: 'email' }] }]
      })
    })
    const email = form.field('email')

    expect(email.state).toMatchObject({
      value: '',
      errors: [],
      invalid: false,
      showError: false
    })

    email.setValue('invalid')
    await form.validate()

    expect(email.state).toMatchObject({
      value: 'invalid',
      error: 'Enter an email',
      invalid: true,
      showError: false
    })

    email.touch()
    expect(email.state.showError).toBe(true)
  })

  it('preserves validation state and snapshot identity for unchanged updates', async () => {
    const form = createForm({
      fields: { name: { initialValue: '' } },
      validation: () => ({
        issues: [{ message: 'Required', path: [{ key: 'name' }] }]
      })
    })

    await form.validate()
    const invalidSnapshot = form.getState()

    form.setValue('name', '')

    expect(form.getState()).toBe(invalidSnapshot)
    expect(form.getState().validation.status).toBe('invalid')
  })

  it('invalidates a pending run when reset restores unchanged values', async () => {
    let resolveValidation!: (result: { value: string }) => void
    const pendingResult = new Promise<{ value: string }>((resolve) => {
      resolveValidation = resolve
    })
    const form = createForm({
      fields: { value: { initialValue: 'original' } },
      validation: () => pendingResult
    })
    const notifications: string[] = []

    form.subscribe((snapshot) => notifications.push(snapshot.validation.status))
    const pending = form.validate()
    expect(form.getState().validation.status).toBe('validating')

    form.reset()
    resolveValidation({ value: 'transformed' })

    expect(await pending).toEqual({ status: 'stale' })
    expect(form.getValues()).toEqual({ value: 'original' })
    expect(form.getState().validation.status).toBe('idle')
    expect(notifications).toEqual(['validating', 'idle'])
  })
})
