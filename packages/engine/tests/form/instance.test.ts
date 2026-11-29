import { describe, expect, it } from 'vitest'
import { createForm } from '@/index'

describe('form instance snapshots', () => {
  it('changes snapshot identity when validation changes without replacing value snapshots', async () => {
    const form = createForm({ fields: { value: { initialValue: 'initial' } } })
    const initial = form.getState()
    const validating = form.validate()
    const inProgress = form.getState()

    expect(inProgress).not.toBe(initial)
    expect(inProgress.values).toBe(initial.values)
    expect(inProgress.validation.status).toBe('validating')

    await validating
    const valid = form.getState()

    expect(valid).not.toBe(inProgress)
    expect(valid.values).toBe(initial.values)
    expect(valid.validation.status).toBe('valid')

    form.setValue('value', 'updated')
    const changed = form.getState()

    expect(changed).not.toBe(valid)
    expect(changed.values).not.toBe(valid.values)
    expect(changed.validation.status).toBe('idle')
  })
})
