import { DestroyRef, Injector, runInInjectionContext } from '@angular/core'
import { describe, expect, it } from 'vitest'
import { injectField, injectForm } from '@/index'

class TestDestroyRef extends DestroyRef {
  private readonly callbacks = new Set<() => void>()
  private isDestroyed = false

  get destroyed(): boolean {
    return this.isDestroyed
  }

  onDestroy(callback: () => void): () => void {
    this.callbacks.add(callback)
    return () => this.callbacks.delete(callback)
  }

  destroy(): void {
    this.isDestroyed = true
    for (const callback of this.callbacks) callback()
    this.callbacks.clear()
  }
}

function createFormInInjectionContext() {
  const destroyRef = new TestDestroyRef()
  const injector = Injector.create({
    providers: [{ provide: DestroyRef, useValue: destroyRef }]
  })
  const form = runInInjectionContext(injector, () =>
    injectForm({ fields: { name: { initialValue: 'Ada' } } })
  )

  return { destroyRef, injector, form }
}

describe('injectForm', () => {
  it('exposes a signal that tracks committed engine snapshots', () => {
    const { injector, form } = createFormInInjectionContext()

    expect(form.state().values.name).toBe('Ada')

    form.setValue('name', 'Grace')

    expect(form.state().values.name).toBe('Grace')
    injector.destroy()
  })

  it('unsubscribes when the injected DestroyRef fires', () => {
    const { destroyRef, injector, form } = createFormInInjectionContext()
    const snapshotAtDestroy = form.state()

    destroyRef.destroy()
    injector.destroy()
    form.setValue('name', 'Grace')

    expect(form.state()).toBe(snapshotAtDestroy)
  })

  it('requires an Angular injection context', () => {
    expect(() => injectForm({ fields: { name: { initialValue: 'Ada' } } })).toThrow()
  })

  it('exposes accessible reactive bindings for controlled fields', () => {
    const { injector, form } = createFormInInjectionContext()
    const field = runInInjectionContext(injector, () =>
      injectField(form, 'name', { id: 'profile-name' })
    )

    expect(field.state().value).toBe('Ada')
    expect(field.inputProps()).toMatchObject({
      id: 'profile-name',
      name: 'name',
      'aria-invalid': undefined
    })

    field.onInput({ target: { value: 'Grace' } })
    expect(field.state().value).toBe('Grace')

    injector.destroy()
  })

  it('returns automatic validation outcomes from field setters', async () => {
    const destroyRef = new TestDestroyRef()
    const injector = Injector.create({
      providers: [{ provide: DestroyRef, useValue: destroyRef }]
    })
    const form = runInInjectionContext(injector, () =>
      injectForm({
        fields: { name: { initialValue: '' } },
        validateOn: ['change'],
        validation: (values) => ({ value: values })
      })
    )
    const field = runInInjectionContext(injector, () => injectField(form, 'name'))

    await expect(field.setValue('Grace')).resolves.toEqual({
      status: 'valid',
      value: { name: 'Grace' }
    })
    expect(form.state().validation.status).toBe('valid')
    injector.destroy()
  })
})
