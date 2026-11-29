import type { StandardSchemaV1 } from '@standard-schema/spec'
import { describe, expect, it, vi } from 'vitest'
import { createForm, defineForm } from '@/index'

describe('prepared definitions', () => {
  it('freezes copied field metadata without freezing caller-owned arrays', () => {
    const allowedValues = ['small', 'large']
    const form = createForm({
      fields: { size: { initialValue: 'small', allowedValues } }
    })

    allowedValues.push('huge')

    expect(Object.isFrozen(form.definition)).toBe(true)
    expect(Object.isFrozen(form.definition.fields)).toBe(true)
    expect(Object.isFrozen(form.definition.fields.size?.allowedValues)).toBe(true)
    expect(form.definition.fields.size?.allowedValues).toEqual(['small', 'large'])
    expect(() => form.setValue('size', 'huge')).toThrow(
      'Field value is not included in allowedValues'
    )
  })

  it('keeps the schema validator captured when the form was prepared', async () => {
    type Input = { value: string }
    type Output = { normalized: string }
    const originalValidate: StandardSchemaV1<Input, Output>['~standard']['validate'] = vi.fn(
      (input: unknown) => ({
        value: { normalized: String((input as Input).value).toUpperCase() }
      })
    )
    const standard = {
      version: 1 as const,
      vendor: 'former-test',
      types: {} as StandardSchemaV1.Types<Input, Output>,
      validate: originalValidate
    }
    const schema = { '~standard': standard }
    const form = createForm(
      defineForm({
        fields: { value: { initialValue: 'input' } },
        validation: schema
      })
    )

    schema['~standard'].validate = () => ({ value: { normalized: 'mutated' } })

    await expect(form.validate()).resolves.toEqual({
      status: 'valid',
      value: { normalized: 'INPUT' }
    })
    expect(originalValidate).toHaveBeenCalledOnce()
  })
})
