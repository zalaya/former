import { createForm, defineForm } from '@former/engine'
import { describe, expect, it } from 'vitest'
import { effectScope } from 'vue'
import { useStepForm } from '@/vue'

describe('useStepForm', () => {
  it('tracks navigation and unsubscribes when its effect scope stops', async () => {
    const form = createForm(
      defineForm({ fields: { name: { initialValue: 'Ada' }, email: { initialValue: 'a@b.test' } } })
    )
    const scope = effectScope()
    const steps = scope.run(() =>
      useStepForm(form, [
        { id: 'name', fields: ['name'] },
        { id: 'email', fields: ['email'] }
      ])
    )
    if (!steps) throw new Error('Expected an active Vue effect scope')

    await steps.next()
    expect(steps.state.value.index).toBe(1)

    scope.stop()
    steps.previous()
    expect(steps.state.value.index).toBe(1)
    expect(steps.state.value.step.id).toBe('email')
  })
})
