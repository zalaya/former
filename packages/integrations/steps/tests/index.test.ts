import { createForm, defineForm } from '@former/engine'
import { describe, expect, it } from 'vitest'
import { createStepForm } from '@/index'

describe('createStepForm', () => {
  it('validates the active step before moving and validates the whole form on submit', async () => {
    const form = createForm(
      defineForm({
        fields: {
          name: { initialValue: '' },
          email: { initialValue: '' }
        },
        validation(values) {
          const issues = []
          if (!values.name) issues.push({ message: 'Enter a name', path: ['name'] })
          if (!values.email.includes('@')) {
            issues.push({ message: 'Enter an email', path: ['email'] })
          }
          return issues.length > 0 ? { issues } : { value: values }
        }
      })
    )
    const steps = createStepForm(form, [
      { id: 'details', fields: ['name'] },
      { id: 'account', fields: ['email'] }
    ])

    await expect(steps.next()).resolves.toEqual({ status: 'invalid', index: 0 })
    expect(form.field('name').state.touched).toBe(true)
    expect(steps.state.step.id).toBe('details')

    await form.setValue('name', 'Ada')
    await expect(steps.next()).resolves.toEqual({ status: 'advanced', index: 1 })
    expect(steps.state).toMatchObject({ isLast: true, step: { id: 'account' } })
    await expect(steps.next()).resolves.toEqual({ status: 'last', index: 1 })
    await expect(steps.submit(() => undefined)).resolves.toMatchObject({ status: 'invalid' })
    expect(form.getState().validation.fieldErrors.email).toEqual(['Enter an email'])
  })

  it('allows moving past errors that belong to later steps', async () => {
    const form = createForm(
      defineForm({
        fields: { first: { initialValue: 'Ready' }, second: { initialValue: '' } },
        validation(values) {
          return values.second
            ? { value: values }
            : { issues: [{ message: 'Required', path: ['second'] }] }
        }
      })
    )
    const steps = createStepForm(form, [
      { id: 'first', fields: ['first'] },
      { id: 'second', fields: ['second'] }
    ])

    await expect(steps.next()).resolves.toEqual({ status: 'advanced', index: 1 })
    expect(form.getState().validation.fieldErrors.second).toEqual(['Required'])
  })

  it('blocks on active or form-level server errors but allows later-step errors', async () => {
    const form = createForm(
      defineForm({
        fields: { first: { initialValue: 'Ready' }, second: { initialValue: 'Ready' } }
      })
    )
    const steps = createStepForm(form, [
      { id: 'first', fields: ['first'] },
      { id: 'second', fields: ['second'] }
    ])

    form.setServerErrors({ fieldErrors: { first: ['Needs attention'] } })
    await expect(steps.next()).resolves.toEqual({ status: 'invalid', index: 0 })

    form.clearServerErrors()
    form.setServerErrors({ fieldErrors: { second: ['Needs attention'] } })
    await expect(steps.next()).resolves.toEqual({ status: 'advanced', index: 1 })

    const anotherForm = createForm(
      defineForm({
        fields: { first: { initialValue: 'Ready' }, second: { initialValue: 'Ready' } }
      })
    )
    const anotherSteps = createStepForm(anotherForm, [
      { id: 'first', fields: ['first'] },
      { id: 'second', fields: ['second'] }
    ])
    anotherForm.setServerErrors({ formErrors: ['Review the form'] })

    await expect(anotherSteps.next()).resolves.toEqual({ status: 'invalid', index: 0 })
  })

  it('returns stale when values change during step validation', async () => {
    let resolveValidation:
      | ((result: { value: { name: string; email: string } }) => void)
      | undefined
    const form = createForm(
      defineForm({
        fields: { name: { initialValue: 'Ada' }, email: { initialValue: '' } },
        validation: () =>
          new Promise<{ value: { name: string; email: string } }>((resolve) => {
            resolveValidation = resolve
          })
      })
    )
    const steps = createStepForm(form, [
      { id: 'name', fields: ['name'] },
      { id: 'email', fields: ['email'] }
    ])
    const navigation = steps.next()

    await form.setValue('name', 'Grace')
    resolveValidation?.({ value: { name: 'Ada', email: '' } })

    await expect(navigation).resolves.toEqual({ status: 'stale' })
    expect(steps.state.index).toBe(0)
  })

  it('resets the active step with the form', async () => {
    const form = createForm(
      defineForm({ fields: { first: { initialValue: 'A' }, second: { initialValue: 'B' } } })
    )
    const steps = createStepForm(form, [
      { id: 'first', fields: ['first'] },
      { id: 'second', fields: ['second'] }
    ])

    steps.previous()
    await steps.next()
    expect(steps.state.index).toBe(1)
    steps.reset()
    expect(steps.state.index).toBe(0)
    expect(form.getValues()).toEqual({ first: 'A', second: 'B' })
  })

  it('accepts nested and array field paths', async () => {
    const form = createForm(
      defineForm({
        fields: {
          profile: { fields: { email: { initialValue: '' } } },
          contacts: { array: { email: { initialValue: '' } } }
        },
        validation(values) {
          return values.profile.email && values.contacts.length > 0
            ? { value: values }
            : {
                issues: [
                  { message: 'Enter an email', path: ['profile', 'email'] },
                  { message: 'Add a contact', path: ['contacts', 0, 'email'] }
                ]
              }
        }
      })
    )
    const steps = createStepForm(form, [
      { id: 'profile', fields: ['profile.email'] },
      { id: 'contacts', fields: ['contacts[0].email'] }
    ])

    await expect(steps.next()).resolves.toEqual({ status: 'invalid', index: 0 })
    expect(form.field('profile.email').state.touched).toBe(true)
  })

  it('rejects unknown field paths with the step ID in the error', () => {
    const form = createForm(defineForm({ fields: { name: { initialValue: '' } } }))

    expect(() => createStepForm(form, [{ id: 'details', fields: ['unknown' as never] }])).toThrow(
      'Unknown field in step "details": unknown'
    )
  })

  it('snapshots step definitions and ignores later caller mutations', () => {
    const form = createForm(
      defineForm({ fields: { name: { initialValue: 'Ada' }, email: { initialValue: 'a@b.test' } } })
    )
    const fields = ['name']
    const firstStep = { id: 'name', fields }
    const steps = createStepForm(form, [firstStep as never, { id: 'email', fields: ['email'] }])

    fields[0] = 'email'
    firstStep.id = 'changed'

    expect(steps.state.step).toEqual({ id: 'name', fields: ['name'] })
    expect(Object.isFrozen(steps.state.step.fields)).toBe(true)
  })

  it('marks an earlier concurrent navigation as stale', async () => {
    const form = createForm(
      defineForm({ fields: { first: { initialValue: 'A' }, second: { initialValue: 'B' } } })
    )
    const steps = createStepForm(form, [
      { id: 'first', fields: ['first'] },
      { id: 'second', fields: ['second'] }
    ])

    const firstNavigation = steps.next()
    const secondNavigation = steps.next()

    await expect(firstNavigation).resolves.toEqual({ status: 'stale' })
    await expect(secondNavigation).resolves.toEqual({ status: 'advanced', index: 1 })
    expect(steps.state.index).toBe(1)
  })

  it('resets its step even when a form subscriber throws after reset commits', async () => {
    const form = createForm(
      defineForm({ fields: { first: { initialValue: 'A' }, second: { initialValue: 'B' } } })
    )
    const steps = createStepForm(form, [
      { id: 'first', fields: ['first'] },
      { id: 'second', fields: ['second'] }
    ])
    await steps.next()
    await steps.next()
    const unsubscribe = form.subscribe(() => {
      throw new Error('form subscriber failed')
    })

    expect(() => steps.reset()).toThrow('Step form reset failed')
    expect(steps.state.index).toBe(0)
    expect(form.getValues()).toEqual({ first: 'A', second: 'B' })
    unsubscribe()
  })
})
