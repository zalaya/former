import type { Signal } from '@angular/core'
import { computed, DestroyRef, inject, signal } from '@angular/core'
import type {
  FieldController,
  FieldControllerState,
  FieldPath,
  FieldsDefinition,
  FormValues,
  PathValue,
  ValidationOutcome
} from '@former/engine'
import type { AngularFormInstance } from '@/inject-form'

export interface AngularFieldBinding<Value, Output> {
  readonly field: FieldController<Value, Output>
  readonly state: Signal<FieldControllerState<Value>>
  readonly id: string
  readonly error: Signal<string | undefined>
  readonly inputProps: Signal<{
    readonly id: string
    readonly name: string
    readonly value: string | number | undefined
    readonly checked: boolean | undefined
    readonly 'aria-invalid': boolean | undefined
    readonly 'aria-describedby': string | undefined
  }>
  readonly labelProps: { readonly for: string }
  readonly descriptionProps: { readonly id: string } | undefined
  readonly errorProps: { readonly id: string; readonly role: 'alert' }
  setValue(value: Value): Promise<ValidationOutcome<Output> | undefined>
  onInput(event: unknown): Promise<ValidationOutcome<Output> | undefined>
  blur(): Promise<ValidationOutcome<Output> | undefined>
}

export function injectField<
  Fields extends FieldsDefinition,
  Output,
  Name extends FieldPath<FormValues<Fields>>
>(
  form: AngularFormInstance<Fields, Output>,
  name: Name,
  options: { readonly id?: string } = {}
): AngularFieldBinding<PathValue<FormValues<Fields>, Name>, Output> {
  const destroyRef = inject(DestroyRef)
  const field = form.field(name)
  const id = options.id ?? `former-${String(name)}`
  const descriptionId = field.definition.description ? `${id}-description` : undefined
  const errorId = `${id}-error`
  const stateSignal = signal(field.state)
  const state = stateSignal.asReadonly()
  const unsubscribe = form.subscribe(() => {
    if (!form.getState().fields[name]) return
    stateSignal.set(field.state)
  })
  const inputProps = computed(() => ({
    id,
    name: String(name),
    value: typeof state().value === 'boolean' ? undefined : (state().value as string | number),
    checked: typeof state().value === 'boolean' ? Boolean(state().value) : undefined,
    'aria-invalid': state().showError || undefined,
    'aria-describedby':
      [descriptionId, state().showError ? errorId : undefined].filter(Boolean).join(' ') ||
      undefined
  }))

  destroyRef.onDestroy(unsubscribe)

  return {
    field,
    state,
    id,
    error: computed(() => (state().showError ? state().error : undefined)),
    inputProps,
    labelProps: { for: id },
    descriptionProps: descriptionId ? { id: descriptionId } : undefined,
    errorProps: { id: errorId, role: 'alert' },
    setValue(value) {
      return field.setValue(value)
    },
    onInput(event) {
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
    blur: () => field.blur()
  }
}
