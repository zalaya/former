import { Injector, runInInjectionContext } from '@angular/core'
import { createForm, defineForm } from '@former/engine'
import { describe, expect, it } from 'vitest'
import { injectStepForm } from '@/angular'

describe('injectStepForm', () => {
  it('tracks navigation and unsubscribes when its injection context is destroyed', async () => {
    const form = createForm(
      defineForm({ fields: { name: { initialValue: 'Ada' }, email: { initialValue: 'a@b.test' } } })
    )
    const injector = Injector.create({ providers: [] })
    const steps = runInInjectionContext(injector, () =>
      injectStepForm(form, [
        { id: 'name', fields: ['name'] },
        { id: 'email', fields: ['email'] }
      ])
    )

    await steps.next()
    expect(steps.state().index).toBe(1)

    injector.destroy()
    steps.previous()
    expect(steps.state().index).toBe(1)
  })

  it('requires an Angular injection context', () => {
    const form = createForm(defineForm({ fields: { name: { initialValue: 'Ada' } } }))

    expect(() => injectStepForm(form, [{ id: 'name', fields: ['name'] }])).toThrow()
  })
})
