import type {
  FieldController,
  FieldControllerState,
  FieldPath,
  FieldsDefinition,
  FormDefinition,
  FormInstance,
  FormSnapshot,
  FormValues,
  PathValue,
  ValidationOutcome
} from '@former/engine'
import { createForm } from '@former/engine'
import type { ComputedRef, PropType, ShallowRef } from 'vue'
import {
  computed,
  defineComponent,
  effectScope,
  getCurrentScope,
  onScopeDispose,
  shallowReadonly,
  shallowRef,
  watch
} from 'vue'

export type VueFormInstance<
  Fields extends FieldsDefinition,
  Output = FormValues<Fields>
> = FormInstance<Fields, Output> & {
  readonly state: Readonly<ShallowRef<FormSnapshot<FormValues<Fields>>>>
}

export function useForm<Fields extends FieldsDefinition, Output = FormValues<Fields>>(
  definition: FormDefinition<Fields, Output>
): VueFormInstance<Fields, Output> {
  if (!getCurrentScope()) {
    throw new Error('useForm must be called inside an active Vue effect scope')
  }

  const form = createForm(definition)
  const state = shallowRef(form.getState())
  const unsubscribe = form.subscribe((snapshot) => {
    state.value = snapshot
  })

  onScopeDispose(unsubscribe)

  return { ...form, state: shallowReadonly(state) }
}

export interface VueFieldBinding<Value, Output> {
  readonly field: FieldController<Value, Output>
  readonly state: ComputedRef<FieldControllerState<Value>>
  readonly id: string
  readonly error: ComputedRef<string | undefined>
  readonly inputProps: ComputedRef<VueFieldInputProps<Output>>
  readonly labelProps: { readonly for: string }
  readonly descriptionProps: { readonly id: string } | undefined
  readonly errorProps: { readonly id: string; readonly role: 'alert' }
}

export interface VueFieldInputProps<Output> {
  readonly id: string
  readonly name: string
  readonly value: string | number | undefined
  readonly checked: boolean | undefined
  readonly 'aria-invalid': boolean | undefined
  readonly 'aria-describedby': string | undefined
  readonly onInput: (event: unknown) => Promise<ValidationOutcome<Output> | undefined>
  readonly onBlur: () => Promise<ValidationOutcome<Output> | undefined>
}

export interface VueFieldSlotProps<Value, Output>
  extends Omit<VueFieldBinding<Value, Output>, 'state' | 'error' | 'inputProps'> {
  readonly state: FieldControllerState<Value>
  readonly error: string | undefined
  readonly inputProps: VueFieldInputProps<Output>
}

export function useField<
  Fields extends FieldsDefinition,
  Output,
  Name extends FieldPath<FormValues<Fields>>
>(
  form: VueFormInstance<Fields, Output>,
  name: Name,
  options: { readonly id?: string } = {}
): VueFieldBinding<PathValue<FormValues<Fields>, Name>, Output> {
  const field = form.field(name)
  const id = options.id ?? `former-${String(name)}`
  const descriptionId = field.definition.description ? `${id}-description` : undefined
  const errorId = `${id}-error`
  const state = computed(() => {
    form.state.value
    return field.state
  })

  const inputProps = computed(() => ({
    id,
    name: String(name),
    value:
      typeof state.value.value === 'boolean' ? undefined : (state.value.value as string | number),
    checked: typeof state.value.value === 'boolean' ? state.value.value : undefined,
    'aria-invalid': state.value.showError || undefined,
    'aria-describedby':
      [descriptionId, state.value.showError ? errorId : undefined].filter(Boolean).join(' ') ||
      undefined,
    onInput(event: unknown): Promise<ValidationOutcome<Output> | undefined> {
      const target = (event as { target?: { value?: string; checked?: boolean } }).target
      if (!target) return Promise.resolve(undefined)

      if (field.definition.control === 'checkbox' || typeof field.state.value === 'boolean') {
        return field.setValue(Boolean(target.checked) as PathValue<FormValues<Fields>, Name>)
      } else if (field.definition.control === 'number') {
        if (target.value === '' || target.value === undefined) {
          return Promise.resolve(undefined)
        }
        const value = Number(target.value)
        if (Number.isFinite(value)) {
          return field.setValue(value as PathValue<FormValues<Fields>, Name>)
        }
        return Promise.resolve(undefined)
      } else if (field.definition.control === 'select' && field.definition.allowedValues) {
        const value = field.definition.allowedValues.find((item) => String(item) === target.value)
        if (value !== undefined) {
          return field.setValue(value as PathValue<FormValues<Fields>, Name>)
        }
        return Promise.resolve(undefined)
      } else {
        return field.setValue((target.value ?? '') as PathValue<FormValues<Fields>, Name>)
      }
    },
    onBlur: () => field.blur()
  }))

  return {
    field,
    state,
    id,
    error: computed(() => (state.value.showError ? state.value.error : undefined)),
    inputProps,
    labelProps: { for: id },
    descriptionProps: descriptionId ? { id: descriptionId } : undefined,
    errorProps: { id: errorId, role: 'alert' }
  }
}

export const Field = defineComponent({
  name: 'FormerField',
  props: {
    form: {
      type: Object as PropType<object>,
      required: true
    },
    name: { type: String, required: true },
    id: { type: String, required: false }
  },
  setup(props, { slots }) {
    let bindingScope = effectScope()
    let binding = bindingScope.run(() =>
      useField(
        props.form as unknown as VueFormInstance<never, never>,
        props.name as never,
        props.id ? { id: props.id } : {}
      )
    ) as VueFieldBinding<unknown, unknown>

    watch(
      () => [props.form, props.name, props.id],
      () => {
        bindingScope.stop()
        bindingScope = effectScope()
        binding = bindingScope.run(() =>
          useField(
            props.form as unknown as VueFormInstance<never, never>,
            props.name as never,
            props.id ? { id: props.id } : {}
          )
        ) as VueFieldBinding<unknown, unknown>
      }
    )

    onScopeDispose(() => bindingScope.stop())

    return () => {
      const slotProps: VueFieldSlotProps<unknown, unknown> = {
        field: binding.field,
        state: binding.state.value,
        id: binding.id,
        error: binding.error.value,
        inputProps: binding.inputProps.value,
        labelProps: binding.labelProps,
        descriptionProps: binding.descriptionProps,
        errorProps: binding.errorProps
      }

      return slots.default?.(slotProps)
    }
  }
})
