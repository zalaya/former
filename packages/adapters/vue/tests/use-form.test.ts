import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, effectScope, h } from 'vue'
import { Field, useField, useForm } from '@/index'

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

  it('returns automatic validation outcomes from value setters', async () => {
    const scope = effectScope()
    const form = scope.run(() =>
      useForm({
        fields: { name: { initialValue: '' } },
        validateOn: ['change'],
        validation: (values) => ({ value: values })
      })
    )
    if (!form) throw new Error('Expected an active Vue effect scope')

    await expect(form.setValue('name', 'Grace')).resolves.toEqual({
      status: 'valid',
      value: { name: 'Grace' }
    })
    expect(form.state.value.validation.status).toBe('valid')
    scope.stop()
  })

  it('binds array fields and tracks append and remove updates', async () => {
    const scope = effectScope()
    const form = scope.run(() =>
      useForm({ fields: { contacts: { array: { email: { initialValue: '' } } } } })
    )
    if (!form) throw new Error('Expected an active Vue effect scope')
    const contacts = form.array('contacts')
    await contacts.append()
    const field = scope.run(() => useField(form, 'contacts[0].email'))
    if (!field) throw new Error('Expected an active Vue effect scope')

    await field.field.setValue('ada@example.com')
    expect(field.state.value.value).toBe('ada@example.com')
    expect(form.state.value.values.contacts).toEqual([{ email: 'ada@example.com' }])

    await contacts.remove(contacts.items[0]?.id ?? '')
    expect(form.state.value.values.contacts).toEqual([])
    scope.stop()
  })

  it('exposes server errors and recomputes field visibility from current values', async () => {
    const scope = effectScope()
    const form = scope.run(() =>
      useForm({
        fields: {
          accountType: { initialValue: 'personal', allowedValues: ['personal', 'business'] },
          taxId: { initialValue: '' }
        },
        fieldVisibility: { taxId: (values) => values.accountType === 'business' }
      })
    )
    if (!form) throw new Error('Expected an active Vue effect scope')

    expect(form.state.value.fields.taxId.visible).toBe(false)
    form.setServerErrors({
      fieldErrors: { taxId: ['Already registered', 'Check the number'] },
      formErrors: ['Please review the form']
    })
    expect(form.state.value.serverErrors).toEqual({
      fieldErrors: { taxId: ['Already registered', 'Check the number'] },
      formErrors: ['Please review the form']
    })
    await form.setValue('accountType', 'business')
    expect(form.state.value.fields.taxId.visible).toBe(true)
    expect(form.state.value.serverErrors.fieldErrors.taxId).toBeUndefined()
    expect(form.state.value.serverErrors.formErrors).toEqual([])
    scope.stop()
  })

  it('rejects calls without a Vue lifecycle scope', () => {
    expect(() => useForm({ fields: { name: { initialValue: 'Ada' } } })).toThrow(
      'useForm must be called inside an active Vue effect scope'
    )
  })

  it('binds an accessible controlled component and displays validation feedback', async () => {
    const scope = effectScope()
    const form = scope.run(() =>
      useForm({
        fields: {
          email: { initialValue: '', label: 'Email', description: 'Used for sign in' }
        },
        validateOnBlur: true,
        validation: (values) =>
          values.email.includes('@')
            ? { value: values }
            : { issues: [{ message: 'Enter a valid email', path: [{ key: 'email' }] }] }
      })
    )
    if (!form) throw new Error('Expected an active Vue effect scope')
    const StyledInput = defineComponent({
      props: { modelValue: { type: String, required: true } },
      emits: ['update:modelValue'],
      setup(props, { attrs, emit }) {
        return () =>
          h('input', {
            ...attrs,
            value: props.modelValue,
            onInput(event: unknown) {
              const target = (event as { target?: { value?: string } }).target
              emit('update:modelValue', target?.value ?? '')
            }
          })
      }
    })
    const wrapper = mount(Field, {
      props: { form, name: 'email' },
      slots: {
        default: ({ field, state, inputProps, labelProps, descriptionProps, error, errorProps }) =>
          h('div', [
            h('label', labelProps, 'Email'),
            h(StyledInput, {
              modelValue: state.value,
              id: inputProps.id,
              name: inputProps.name,
              'aria-invalid': inputProps['aria-invalid'],
              'aria-describedby': inputProps['aria-describedby'],
              onBlur: inputProps.onBlur,
              'onUpdate:modelValue': (value: string) => field.setValue(value)
            }),
            descriptionProps && h('span', descriptionProps, 'Used for sign in'),
            error && h('span', errorProps, error)
          ])
      }
    })

    const input = wrapper.get('input')
    expect(input.attributes('aria-describedby')).toContain('description')
    await input.setValue('not-an-email')
    expect(form.getValue('email')).toBe('not-an-email')
    await input.trigger('blur')

    expect(wrapper.get('[role="alert"]').text()).toBe('Enter a valid email')
    expect(input.attributes('aria-invalid')).toBe('true')
    wrapper.unmount()
    scope.stop()
  })

  it('updates the binding path when a keyed array row moves', async () => {
    const scope = effectScope()
    const form = scope.run(() =>
      useForm({
        fields: { contacts: { array: { email: { initialValue: '' } } } }
      })
    )
    if (!form) throw new Error('Expected an active Vue effect scope')
    const contacts = form.array('contacts')
    await contacts.append({ email: 'first@example.com' })
    await contacts.append({ email: 'second@example.com' })
    const firstId = contacts.items[0]?.id
    if (!firstId) throw new Error('Expected the first contact item')

    const wrapper = mount(Field, {
      props: { form, name: 'contacts[0].email' },
      slots: {
        default: ({ inputProps }) =>
          h('input', {
            id: inputProps.id,
            name: inputProps.name,
            value: inputProps.value,
            onInput: inputProps.onInput
          })
      }
    })

    expect(wrapper.get('input').attributes('id')).toBe('former-contacts[0].email')
    await contacts.move(firstId, 1)
    await wrapper.setProps({ name: 'contacts[1].email' })
    expect(wrapper.get('input').attributes('id')).toBe('former-contacts[1].email')

    await wrapper.get('input').setValue('moved@example.com')
    expect(form.getValue('contacts[1].email')).toBe('moved@example.com')
    expect(form.getValue('contacts[0].email')).toBe('second@example.com')

    wrapper.unmount()
    scope.stop()
  })
})
