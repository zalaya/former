import { describe, expect, it } from 'vitest'
import { createForm } from '@/index'

describe('form state', () => {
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
