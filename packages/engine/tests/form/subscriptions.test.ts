import { describe, expect, it, vi } from 'vitest'
import { createForm } from '@/index'

describe('form subscriptions', () => {
  it('delivers nested updates in committed snapshot order', () => {
    const form = createForm({ fields: { value: { initialValue: 'initial' } } })
    const deliveries: string[] = []

    form.subscribe((snapshot) => {
      deliveries.push(`first:${snapshot.values.value}`)
      if (snapshot.values.value === 'one') form.setValue('value', 'two')
    })
    form.subscribe((snapshot) => deliveries.push(`second:${snapshot.values.value}`))

    form.setValue('value', 'one')

    expect(deliveries).toEqual(['first:one', 'second:one', 'first:two', 'second:two'])
  })

  it('notifies every subscriber and reports listener failures after committing', () => {
    const form = createForm({ fields: { value: { initialValue: 'before' } } })
    const failingListener = vi.fn(() => {
      throw new Error('listener failed')
    })
    const listener = vi.fn()

    form.subscribe(failingListener)
    form.subscribe(listener)

    expect(() => form.setValue('value', 'after')).toThrow(AggregateError)
    expect(failingListener).toHaveBeenCalledOnce()
    expect(listener).toHaveBeenCalledOnce()
    expect(form.getValue('value')).toBe('after')

    expect(() => form.setValue('value', 'after again')).toThrow(AggregateError)
    expect(failingListener).toHaveBeenCalledTimes(2)
    expect(listener).toHaveBeenCalledTimes(2)
  })

  it('drains queued snapshots when a listener updates and then throws', () => {
    const form = createForm({ fields: { value: { initialValue: 'initial' } } })
    const deliveries: string[] = []

    form.subscribe((snapshot) => {
      deliveries.push(`first:${snapshot.values.value}`)
      if (snapshot.values.value === 'one') {
        form.setValue('value', 'two')
        throw new Error('listener failed after nested update')
      }
    })
    form.subscribe((snapshot) => deliveries.push(`second:${snapshot.values.value}`))

    expect(() => form.setValue('value', 'one')).toThrow(AggregateError)
    expect(deliveries).toEqual(['first:one', 'second:one', 'first:two', 'second:two'])
    expect(form.getValue('value')).toBe('two')
  })
})
