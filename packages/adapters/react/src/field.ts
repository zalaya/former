import type {
  FieldController,
  FieldControllerState,
  FieldPath,
  FieldsDefinition,
  FormValues,
  PathValue,
  ValidationOutcome
} from '@former/engine'
import type { ChangeEvent, ReactElement, ReactNode } from 'react'
import { createElement, Fragment, useId, useSyncExternalStore } from 'react'
import type { ReactFormInstance } from '@/use-form'

interface InputTarget {
  readonly value: string
  readonly checked: boolean
  readonly type: string
}

export interface ReactFieldBinding<Value, Output> {
  readonly field: FieldController<Value, Output>
  readonly state: FieldControllerState<Value>
  readonly id: string
  readonly error: string | undefined
  readonly inputProps: {
    readonly id: string
    readonly name: string
    readonly value: string | number | undefined
    readonly checked: boolean | undefined
    readonly onChange: (
      event: ChangeEvent<InputTarget>
    ) => Promise<ValidationOutcome<Output> | undefined>
    readonly onBlur: () => Promise<ValidationOutcome<Output> | undefined>
    readonly 'aria-invalid': boolean | undefined
    readonly 'aria-describedby': string | undefined
  }
  readonly labelProps: { readonly htmlFor: string }
  readonly descriptionProps: { readonly id: string } | undefined
  readonly errorProps: { readonly id: string; readonly role: 'alert' }
}

export function useField<
  Fields extends FieldsDefinition,
  Output,
  Name extends FieldPath<FormValues<Fields>>
>(
  form: ReactFormInstance<Fields, Output>,
  name: Name
): ReactFieldBinding<PathValue<FormValues<Fields>, Name>, Output> {
  const field = form.field(name)
  useSyncExternalStore(form.subscribe, form.getState, form.getState)
  const state = field.state
  const id = useId()
  const descriptionId = field.definition.description ? `${id}-description` : undefined
  const errorId = `${id}-error`
  const describedBy =
    [descriptionId, state.showError ? errorId : undefined].filter(Boolean).join(' ') || undefined

  function onChange(
    event: ChangeEvent<InputTarget>
  ): Promise<ValidationOutcome<Output> | undefined> {
    const target = event.currentTarget
    const control = field.definition.control

    if (control === 'checkbox' || typeof field.state.value === 'boolean') {
      return field.setValue(target.checked as PathValue<FormValues<Fields>, Name>)
    }

    if (control === 'number') {
      if (target.value === '') return Promise.resolve(undefined)
      const value = Number(target.value)
      if (Number.isFinite(value)) {
        return field.setValue(value as PathValue<FormValues<Fields>, Name>)
      }
      return Promise.resolve(undefined)
    }

    if (control === 'select' && field.definition.allowedValues) {
      const value = field.definition.allowedValues.find((item) => String(item) === target.value)
      if (value !== undefined) {
        return field.setValue(value as PathValue<FormValues<Fields>, Name>)
      }
    }

    return field.setValue(target.value as PathValue<FormValues<Fields>, Name>)
  }

  return {
    field,
    state,
    id,
    error: state.showError ? state.error : undefined,
    inputProps: {
      id,
      name: String(name),
      value: typeof state.value === 'boolean' ? undefined : (state.value as string | number),
      checked: typeof state.value === 'boolean' ? state.value : undefined,
      onChange,
      onBlur: () => field.blur(),
      'aria-invalid': state.showError || undefined,
      'aria-describedby': describedBy
    },
    labelProps: { htmlFor: id },
    descriptionProps: descriptionId ? { id: descriptionId } : undefined,
    errorProps: { id: errorId, role: 'alert' }
  }
}

export interface FieldProps<
  Fields extends FieldsDefinition,
  Output,
  Name extends FieldPath<FormValues<Fields>>
> {
  readonly form: ReactFormInstance<Fields, Output>
  readonly name: Name
  readonly children?: (
    binding: ReactFieldBinding<PathValue<FormValues<Fields>, Name>, Output>
  ) => ReactNode
}

export function Field<
  Fields extends FieldsDefinition,
  Output,
  Name extends FieldPath<FormValues<Fields>>
>(props: FieldProps<Fields, Output, Name>): ReactElement {
  return createElement(Fragment, null, props.children?.(useField(props.form, props.name)))
}
