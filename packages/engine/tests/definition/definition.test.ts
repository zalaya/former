import type { StandardSchemaV1 } from '@standard-schema/spec'
import { describe, expectTypeOf, it } from 'vitest'
import { createForm, defineForm, type ValidationOutcome } from '@/index'

describe('form definition inference', () => {
  it('infers custom function output separately from editable values', () => {
    const form = createForm(
      defineForm({
        fields: { name: { initialValue: 'Ada' } },
        validation: (values) => ({ value: { length: values.name.length } })
      })
    )

    expectTypeOf<Awaited<ReturnType<typeof form.validate>>>().toEqualTypeOf<
      ValidationOutcome<{ length: number }>
    >()
  })

  it('infers schema output while accepting the editable input shape', () => {
    type Input = { amount: string }
    type Output = { amount: number }
    const schema = {
      '~standard': {
        version: 1 as const,
        vendor: 'former-type-test',
        types: {} as StandardSchemaV1.Types<Input, Output>,
        validate: (value: unknown) => ({
          value: { amount: Number((value as Input).amount) }
        })
      }
    }
    const form = createForm(
      defineForm({
        fields: { amount: { initialValue: '' } },
        validation: schema
      })
    )

    expectTypeOf<Awaited<ReturnType<typeof form.validate>>>().toEqualTypeOf<
      ValidationOutcome<Output>
    >()
  })
})
