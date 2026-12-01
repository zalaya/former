import type { FieldsDefinition, FormInstance, FormValues } from '@former/engine'
import { useMemo, useState, useSyncExternalStore } from 'react'
import type { FormStep, StepForm, StepFormState } from '@/index'
import { createStepForm } from '@/index'

export type ReactStepForm<Values, Output> = StepForm<Values, Output> & {
  readonly state: StepFormState<Values>
}

export function useStepForm<Fields extends FieldsDefinition, Output>(
  form: FormInstance<Fields, Output>,
  steps: readonly FormStep<FormValues<Fields>>[]
): ReactStepForm<FormValues<Fields>, Output> {
  const [stepForm] = useState(() => createStepForm(form, steps))
  const subscribe = useMemo(
    () => (onStoreChange: () => void) => stepForm.subscribe(() => onStoreChange()),
    [stepForm]
  )
  const getSnapshot = useMemo(() => () => stepForm.state, [stepForm])
  const state = useSyncExternalStore(subscribe, getSnapshot, getSnapshot)

  return useMemo(() => ({ ...stepForm, state }), [stepForm, state])
}
