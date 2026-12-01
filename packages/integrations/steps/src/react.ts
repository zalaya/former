import type { FieldsDefinition, FormInstance, FormValues } from '@former/engine'
import { useMemo, useSyncExternalStore } from 'react'
import type { FormStep, StepForm, StepFormState } from '@/index'
import { createStepForm } from '@/index'

export type ReactStepForm<Values, Output> = StepForm<Values, Output> & {
  readonly state: StepFormState<Values>
}

export function useStepForm<Fields extends FieldsDefinition, Output>(
  form: FormInstance<Fields, Output>,
  steps: readonly FormStep<FormValues<Fields>>[]
): ReactStepForm<FormValues<Fields>, Output> {
  const stepForm = useMemo(() => createStepForm(form, steps), [form, steps])
  const state = useSyncExternalStore(
    stepForm.subscribe,
    () => stepForm.state,
    () => stepForm.state
  )

  return useMemo(() => ({ ...stepForm, state }), [stepForm, state])
}
