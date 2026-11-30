import { describe, expect, it } from 'vitest'
import { createForm } from '@/index'

describe('form state', () => {
  it('tracks field dirty and touched state and clears touched state on reset', () => {
    const form = createForm({
      fields: {
        firstName: { initialValue: '' },
        lastName: { initialValue: '' }
      }
    })

    expect(form.getState().fields.firstName).toEqual({ touched: false, dirty: false })
    form.setValue('firstName', 'Ada')
    form.touch('lastName')

    expect(form.getState().fields.firstName).toEqual({ touched: false, dirty: true })
    expect(form.getState().fields.lastName).toEqual({ touched: true, dirty: false })
    expect(form.getState().dirty).toBe(true)

    form.reset()

    expect(form.getState().fields.firstName).toEqual({ touched: false, dirty: false })
    expect(form.getState().fields.lastName).toEqual({ touched: false, dirty: false })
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
