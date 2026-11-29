import { DestroyRef, Injector, runInInjectionContext } from '@angular/core'
import { describe, expect, it } from 'vitest'
import { injectForm } from '@/index'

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
})
