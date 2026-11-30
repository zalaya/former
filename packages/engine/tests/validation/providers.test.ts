import { type } from 'arktype'
import Joi from 'joi'
import * as v from 'valibot'
import { describe, expect, expectTypeOf, it } from 'vitest'
import * as yup from 'yup'
import { z } from 'zod'
import { createForm, defineForm } from '@/index'

const fields = {
  email: { initialValue: '' },
  age: { initialValue: '' }
}

describe('Standard Schema providers', () => {
  it.each([
    [
      'Zod',
      z.object({
        email: z.string().email(),
        age: z.string().transform(Number)
      })
    ],
    [
      'Valibot',
      v.object({
        email: v.pipe(v.string(), v.email()),
        age: v.pipe(v.string(), v.transform(Number))
      })
    ],
    [
      'ArkType',
      type({
        email: 'string.email',
        age: 'string.numeric.parse'
      })
    ]
  ])('validates and returns transformed output with %s', async (_provider, schema) => {
    const form = createForm(defineForm({ fields, validation: schema }))
    form.setValues({ email: 'ada@example.com', age: '36' })

    const result = await form.validate()
    if (result.status === 'valid') {
      expectTypeOf(result.value).toEqualTypeOf<{ email: string; age: number }>()
    }
    await expect(Promise.resolve(result)).resolves.toMatchObject({
      status: 'valid',
      value: { email: 'ada@example.com', age: 36 }
    })
    expect(form.getValues()).toEqual({ email: 'ada@example.com', age: '36' })
  })

  it('supports asynchronous Standard Schema validation', async () => {
    const schema = z.object({
      email: z
        .string()
        .email()
        .refine(async (email) => email.endsWith('@example.com')),
      age: z.string()
    })
    const form = createForm(defineForm({ fields, validation: schema }))
    form.setValues({ email: 'ada@example.com', age: '36' })

    const result = await form.validate()
    if (result.status === 'valid') {
      expectTypeOf(result.value).toEqualTypeOf<{ email: string; age: string }>()
    }
    await expect(Promise.resolve(result)).resolves.toMatchObject({
      status: 'valid',
      value: { email: 'ada@example.com', age: '36' }
    })
  })

  it.each([
    ['Zod', z.object({ email: z.string().email(), age: z.string() })],
    [
      'Valibot',
      v.object({
        email: v.pipe(v.string(), v.email()),
        age: v.string()
      })
    ],
    ['ArkType', type({ email: 'string.email', age: 'string' })],
    [
      'Yup',
      yup.object({
        email: yup.string().email().required(),
        age: yup.string().required()
      })
    ],
    [
      'Joi',
      Joi.object({
        email: Joi.string().email().required(),
        age: Joi.string().required()
      })
    ]
  ])('maps provider issues to field errors with %s', async (_provider, schema) => {
    const form = createForm(defineForm({ fields, validation: schema }))
    form.setValues({ email: 'not-an-email', age: '36' })

    await expect(form.validate()).resolves.toMatchObject({ status: 'invalid' })
    expect(form.getState().validation.status).toBe('invalid')
    expect(form.getState().validation.fieldErrors.email).toHaveLength(1)
    expect(form.getState().validation.formErrors).toEqual([])
  })

  it('accepts transformed output from Yup', async () => {
    const schema = yup.object({
      age: yup.string().transform((_value, original) => String(original).trim())
    })
    const form = createForm(
      defineForm({ fields: { age: { initialValue: ' 36 ' } }, validation: schema })
    )

    const result = await form.validate()
    if (result.status === 'valid') {
      expectTypeOf(result.value).toEqualTypeOf<{ age?: string | undefined }>()
    }
    await expect(Promise.resolve(result)).resolves.toMatchObject({
      status: 'valid',
      value: { age: '36' }
    })
  })

  it('accepts transformed output from Joi', async () => {
    const schema = Joi.object<{ age: number }>({ age: Joi.number() })
    const form = createForm(
      defineForm({ fields: { age: { initialValue: '36' } }, validation: schema })
    )

    const result = await form.validate()
    if (result.status === 'valid') {
      expectTypeOf(result.value).toEqualTypeOf<{ age: number }>()
    }
    await expect(Promise.resolve(result)).resolves.toMatchObject({
      status: 'valid',
      value: { age: 36 }
    })
  })
})
