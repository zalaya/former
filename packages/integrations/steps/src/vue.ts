import type { FieldsDefinition, FormInstance, FormValues } from '@former/engine'
import type { ShallowRef } from 'vue'
import { getCurrentScope, onScopeDispose, shallowReadonly, shallowRef } from 'vue'
import type { FormStep, StepForm, StepFormState } from '@/index'
import { createStepForm } from '@/index'

export type VueStepForm<Values, Output> = Omit<StepForm<Values, Output>, 'state'> & {
  readonly state: Readonly<ShallowRef<StepFormState<Values>>>
}

export function useStepForm<Fields extends FieldsDefinition, Output>(
  form: FormInstance<Fields, Output>,
  steps: readonly FormStep<FormValues<Fields>>[]
): VueStepForm<FormValues<Fields>, Output> {
  if (!getCurrentScope()) {
    throw new Error('useStepForm must be called inside an active Vue effect scope')
  }

  const stepForm = createStepForm(form, steps)
  const state = shallowRef(stepForm.state)
  const unsubscribe = stepForm.subscribe((snapshot) => {
    state.value = snapshot
  })

  onScopeDispose(unsubscribe)

  return {
    ...stepForm,
    state: shallowReadonly(state)
  }
}
