import { describe, expect, it } from 'vitest'
import { createForm } from '@/index'

describe('field constraints', () => {
  it('keeps batch updates atomic when a later value violates its field constraints', () => {
    const form = createForm({
      fields: {
        name: { initialValue: 'Ada', allowedValues: ['Ada', 'Grace'] },
        age: { initialValue: 37, control: 'number' }
      }
    })
    const snapshot = form.getState()

    expect(() => form.setValues({ name: 'Grace', age: Number.POSITIVE_INFINITY })).toThrow(
      'Field values must be strings, finite numbers, or booleans'
    )
    expect(form.getValues()).toEqual({ name: 'Ada', age: 37 })
    expect(form.getState()).toBe(snapshot)

    expect(() => form.setValues({ name: 'Lin', age: 38 })).toThrow(
      'Field value is not included in allowedValues'
    )
    expect(form.getValues()).toEqual({ name: 'Ada', age: 37 })
  })
})
