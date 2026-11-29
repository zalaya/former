import { describe, expect, it } from 'vitest'
import { effectScope } from 'vue'
import { useForm } from '@/index'

describe('useForm', () => {
  it('keeps a shallow readonly snapshot synchronized with the engine', () => {
    const scope = effectScope()
    const form = scope.run(() => useForm({ fields: { name: { initialValue: 'Ada' } } }))
    if (!form) throw new Error('Expected an active Vue effect scope')

    const initialSnapshot = form.state.value

    form.setValue('name', 'Grace')

    expect(form.state.value.values.name).toBe('Grace')
    expect(form.state.value).not.toBe(initialSnapshot)

    scope.stop()
  })

  it('unsubscribes when its Vue effect scope stops', () => {
    const scope = effectScope()
    const form = scope.run(() => useForm({ fields: { name: { initialValue: 'Ada' } } }))
    if (!form) throw new Error('Expected an active Vue effect scope')
    const snapshotAtDispose = form.state.value

    scope.stop()
    form.setValue('name', 'Grace')

    expect(form.state.value).toBe(snapshotAtDispose)
  })

  it('rejects calls without a Vue lifecycle scope', () => {
    expect(() => useForm({ fields: { name: { initialValue: 'Ada' } } })).toThrow(
      'useForm must be called inside an active Vue effect scope'
    )
  })
})
