import type { Signal } from '@angular/core'
import { DestroyRef, inject, signal } from '@angular/core'
import type {
  FieldsDefinition,
  FormDefinition,
  FormInstance,
  FormSnapshot,
  FormValues
} from '@former/engine'
import { createForm } from '@former/engine'

export type AngularFormInstance<
  Fields extends FieldsDefinition,
  Output = FormValues<Fields>
> = FormInstance<Fields, Output> & {
  readonly state: Signal<FormSnapshot<FormValues<Fields>>>
}

export function injectForm<Fields extends FieldsDefinition, Output = FormValues<Fields>>(
  definition: FormDefinition<Fields, Output>
): AngularFormInstance<Fields, Output> {
  const destroyRef = inject(DestroyRef)
  const form = createForm(definition)
  const state = signal(form.getState())
  const unsubscribe = form.subscribe((snapshot) => {
    state.set(snapshot)
  })

  destroyRef.onDestroy(unsubscribe)

  return { ...form, state: state.asReadonly() }
}
