import type { Signal } from '@angular/core'
import { DestroyRef, inject, signal } from '@angular/core'
import type { FieldsDefinition, FormInstance, FormValues } from '@former/engine'
import type { FormStep, StepForm, StepFormState } from '@/index'
import { createStepForm } from '@/index'

export type AngularStepForm<Values, Output> = Omit<StepForm<Values, Output>, 'state'> & {
  readonly state: Signal<StepFormState<Values>>
}

export function injectStepForm<Fields extends FieldsDefinition, Output>(
  form: FormInstance<Fields, Output>,
  steps: readonly FormStep<FormValues<Fields>>[]
): AngularStepForm<FormValues<Fields>, Output> {
  const destroyRef = inject<DestroyRef>(DestroyRef)
  const stepForm = createStepForm(form, steps)
  const state = signal(stepForm.state)
  const unsubscribe = stepForm.subscribe((snapshot) => {
    state.set(snapshot)
  })

  destroyRef.onDestroy(unsubscribe)

  return {
    ...stepForm,
    state: state.asReadonly()
  }
}
