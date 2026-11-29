import type { FieldsDefinition, FormDefinition, FormValues } from '@/definition/definition'
import { prepareDefinition } from '@/definition/prepare'
import { createFormStore } from '@/form/store'
import { createSubscriptions } from '@/form/subscriptions'
import type { FormInstance, FormSnapshot } from '@/form/types'
import { createValidation } from '@/validation/run'

export function createForm<Fields extends FieldsDefinition, Output = FormValues<Fields>>(
  definition: FormDefinition<Fields, Output>
): FormInstance<Fields, Output> {
  const prepared = prepareDefinition(definition)
  const snapshot = prepared.definition
  const subscriptions = createSubscriptions<FormSnapshot<FormValues<Fields>>>()
  const state = createFormStore(snapshot.fields, prepared.initialValues)
  let cachedSnapshot: FormSnapshot<FormValues<Fields>> | undefined

  function getState(): FormSnapshot<FormValues<Fields>> {
    const formState = state.getState()
    const validationState = validation.getState()

    if (
      cachedSnapshot?.values === formState.values &&
      cachedSnapshot.validation === validationState
    ) {
      return cachedSnapshot
    }

    cachedSnapshot = Object.freeze({ ...formState, validation: validationState })
    return cachedSnapshot
  }

  const validation = createValidation(snapshot.validation, () => subscriptions.notify(getState()))

  function invalidateAndNotify(valuesChanged: boolean): void {
    const validationChanged = validation.invalidate()
    if (valuesChanged || validationChanged) subscriptions.notify(getState())
  }

  function publishChange(changed: boolean): void {
    if (!changed) return

    invalidateAndNotify(true)
  }

  return {
    definition: snapshot,
    getValue: state.getValue,
    getValues: state.getValues,
    getState,
    validate: () => validation.validate(state.getValues()),
    setValue(name, value) {
      publishChange(state.setValue(name, value))
    },
    setValues(values) {
      publishChange(state.setValues(values))
    },
    reset() {
      invalidateAndNotify(state.reset())
    },
    subscribe: subscriptions.subscribe
  }
}
