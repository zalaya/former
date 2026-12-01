import { defineForm, type ValidationOutcome } from '@former/engine'
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react'
import { createElement, StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, expectTypeOf, it } from 'vitest'
import type { FieldProps } from '@/index'
import { Field, useForm } from '@/index'

function Probe() {
  const form = useForm({ fields: { name: { initialValue: 'Ada' } } })
  return createElement('output', null, form.state.values.name)
}

function AccessibleFieldForm() {
  const form = useForm({
    fields: {
      email: { initialValue: '', label: 'Email', description: 'Used for sign in' }
    },
    validateOnBlur: true,
    validation: (values) =>
      values.email.includes('@')
        ? { value: values }
        : { issues: [{ message: 'Enter a valid email', path: [{ key: 'email' }] }] }
  })
  type Fields = typeof form.definition.fields
  type Output = Extract<Awaited<ReturnType<typeof form.validate>>, { status: 'valid' }>['value']
  const EmailField = Field<Fields, Output, 'email'>
  const children: NonNullable<FieldProps<Fields, Output, 'email'>['children']> = ({
    inputProps,
    labelProps,
    descriptionProps,
    error,
    errorProps
  }) =>
    createElement(
      'div',
      null,
      createElement('label', { ...labelProps, htmlFor: inputProps.id }, 'Email'),
      createElement('input', { ...inputProps, type: 'email' }),
      descriptionProps && createElement('span', descriptionProps, 'Used for sign in'),
      error && createElement('span', errorProps, error)
    )

  return createElement(EmailField, { form, name: 'email', children })
}

describe('useForm', () => {
  it('creates one stable form instance and exposes its reactive snapshot', () => {
    const definition = {
      fields: { name: { initialValue: 'Ada' } }
    }
    const { result, rerender } = renderHook(({ label }) => ({ form: useForm(definition), label }), {
      initialProps: { label: 'first' },
      wrapper: StrictMode
    })
    const initialForm = result.current.form

    expect(initialForm.state.values).toEqual({ name: 'Ada' })

    rerender({ label: 'second' })

    expect(result.current.form).toBe(initialForm)
    expect(result.current.label).toBe('second')
  })

  it('rerenders with committed values and validation state', async () => {
    const { result } = renderHook(() =>
      useForm({
        fields: { name: { initialValue: '' } },
        validation: (values) =>
          values.name
            ? { value: values }
            : { issues: [{ message: 'Required', path: [{ key: 'name' }] }] }
      })
    )

    await act(async () => {
      await result.current.validate()
    })
    expect(result.current.state.validation.status).toBe('invalid')
    expect(result.current.state.validation.fieldErrors.name).toEqual(['Required'])

    await act(async () => {
      await result.current.setValue('name', 'Grace')
    })

    expect(result.current.state.values.name).toBe('Grace')
    expect(result.current.state.validation.status).toBe('idle')

    await act(async () => {
      await result.current.validate()
    })
    expect(result.current.state.validation.status).toBe('valid')
  })

  it('returns automatic validation outcomes from value setters', async () => {
    const { result } = renderHook(() =>
      useForm({
        fields: { name: { initialValue: '' } },
        validateOn: ['change'],
        validation: (values) => ({ value: values })
      })
    )
    let outcome!: Awaited<ReturnType<typeof result.current.setValue>>

    await act(async () => {
      outcome = await result.current.setValue('name', 'Ada')
    })

    expect(outcome).toEqual({ status: 'valid', value: { name: 'Ada' } })
    expect(result.current.state.validation.status).toBe('valid')
  })

  it('exposes server errors and recomputes field visibility from current values', async () => {
    const { result } = renderHook(() =>
      useForm({
        fields: {
          accountType: { initialValue: 'personal', allowedValues: ['personal', 'business'] },
          taxId: { initialValue: '' }
        },
        fieldVisibility: { taxId: (values) => values.accountType === 'business' }
      })
    )
    const initialSnapshot = result.current.state

    expect(initialSnapshot.fields.taxId.visible).toBe(false)
    act(() => {
      result.current.setServerErrors({
        fieldErrors: { taxId: ['Already registered', 'Check the number'] },
        formErrors: ['Please review the form']
      })
    })
    expect(result.current.state.serverErrors).toEqual({
      fieldErrors: { taxId: ['Already registered', 'Check the number'] },
      formErrors: ['Please review the form']
    })
    expect(result.current.field('taxId').state.errors).toEqual([
      'Already registered',
      'Check the number'
    ])

    await act(async () => {
      await result.current.setValue('accountType', 'business')
    })
    expect(result.current.state.fields.taxId.visible).toBe(true)
    expect(result.current.state.serverErrors.fieldErrors.taxId).toBeUndefined()
    expect(result.current.state.serverErrors.formErrors).toEqual([])
  })

  it('uses the initial definition for the lifetime of a mounted form', async () => {
    const { result, rerender } = renderHook(
      ({ initialValue }) => useForm({ fields: { value: { initialValue } } }),
      { initialProps: { initialValue: 'first' } }
    )

    await act(async () => {
      await result.current.setValue('value', 'edited')
    })
    rerender({ initialValue: 'replacement' })

    expect(result.current.state.values.value).toBe('edited')
    expect(result.current.getValue('value')).toBe('edited')
  })

  it('preserves engine value and validation output types', () => {
    const { result } = renderHook(() =>
      useForm(
        defineForm({
          fields: { amount: { initialValue: '12' } },
          validation: (values) => ({ value: { amount: Number(values.amount) } })
        })
      )
    )

    expectTypeOf(result.current.state.values.amount).toEqualTypeOf<string>()
    expectTypeOf<Awaited<ReturnType<typeof result.current.validate>>>().toEqualTypeOf<
      ValidationOutcome<{ amount: number }>
    >()
  })

  it('renders its initial snapshot during server rendering', () => {
    expect(renderToString(createElement(Probe))).toBe('<output>Ada</output>')
  })

  it('keeps array field bindings reactive through stable item operations', async () => {
    const { result } = renderHook(() =>
      useForm(
        defineForm({
          fields: { contacts: { array: { email: { initialValue: '' } } } }
        })
      )
    )
    let itemId = ''

    await act(async () => {
      await result.current.array('contacts').append()
      itemId = result.current.array('contacts').items.at(0)?.id ?? ''
    })

    expect(itemId).not.toBe('')

    await act(async () => {
      await result.current.field('contacts[0].email').setValue('ada@example.com')
    })
    expect(result.current.getValue('contacts[0].email')).toBe('ada@example.com')

    await act(async () => {
      await result.current.array('contacts').remove(itemId)
    })
    expect(result.current.state.values.contacts).toEqual([])
  })

  it('binds an accessible custom controlled input and displays validation feedback', async () => {
    render(createElement(AccessibleFieldForm))
    const input = screen.getByRole('textbox', { name: 'Email' }) as unknown as {
      getAttribute(name: string): string | null
    }

    expect(input.getAttribute('aria-describedby')).toContain('description')

    fireEvent.blur(input)

    await waitFor(() => {
      expect(
        (screen.getByRole('alert') as unknown as { textContent: string | null }).textContent
      ).toBe('Enter a valid email')
      expect(input.getAttribute('aria-invalid')).toBe('true')
    })
  })
})
