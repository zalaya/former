import { defineForm, type ValidationOutcome } from '@former/engine'
import { act, renderHook } from '@testing-library/react'
import { createElement, StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, expectTypeOf, it } from 'vitest'
import { useForm } from '@/index'

function Probe() {
  const form = useForm({ fields: { name: { initialValue: 'Ada' } } })
  return createElement('output', null, form.state.values.name)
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

    act(() => result.current.setValue('name', 'Grace'))

    expect(result.current.state.values.name).toBe('Grace')
    expect(result.current.state.validation.status).toBe('idle')

    await act(async () => {
      await result.current.validate()
    })
    expect(result.current.state.validation.status).toBe('valid')
  })

  it('uses the initial definition for the lifetime of a mounted form', () => {
    const { result, rerender } = renderHook(
      ({ initialValue }) => useForm({ fields: { value: { initialValue } } }),
      { initialProps: { initialValue: 'first' } }
    )

    act(() => result.current.setValue('value', 'edited'))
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
})
