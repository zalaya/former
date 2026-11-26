import { getInitialValues } from '@/definition/initial-values'
import { copyDefinition } from '@/definition/snapshot'
import type { FormDefinition, FormValues } from '@/definition/types'
import type { FieldsDefinition } from '@/fields/types'
import { assertValue } from '@/fields/validation'
import { createSnapshotReader } from '@/form/snapshot'
import type { FormInstance, FormSnapshot } from '@/form/types'
import { createState } from '@/state/create-state'
import { assertField } from '@/state/values'
import { createSubscriptions } from '@/subscriptions/create-subscriptions'
import { createValidation } from '@/validation/create-validation'

export function createForm<Fields extends FieldsDefinition, Output = FormValues<Fields>>(
  definition: FormDefinition<Fields, Output>
): FormInstance<Fields, Output> {
  const snapshot = copyDefinition(definition)
  const state = createState(getInitialValues(snapshot.fields))
  const subscriptions = createSubscriptions<FormSnapshot<FormValues<Fields>>>()
  const validation = createValidation(snapshot.validation, notify)
  const getState = createSnapshotReader(state.getState, validation.getState)

  function notify(): void {
    subscriptions.notify(getState())
  }

  function assertUpdate(name: PropertyKey, value: unknown): void {
    assertField(snapshot.fields, name)

    const field = snapshot.fields[name as keyof Fields]

    if (!field) throw new Error(`Unknown field: ${String(name)}`)

    assertValue(field, value)
  }

  function notifyIfChanged(changed: boolean): void {
    if (!changed) return

    validation.invalidate()
    notify()
  }

  return {
    definition: snapshot,
    getValue: state.getValue,
    getValues: state.getValues,
    getState,
    validate: () => validation.validate(state.getValues()),
    setValue(name, value) {
      assertUpdate(name, value)

      notifyIfChanged(state.setValue(name, value))
    },
    setValues(values) {
      const nextValues = { ...values }

      for (const name of Reflect.ownKeys(nextValues)) {
        assertUpdate(name, nextValues[name as keyof typeof nextValues])
      }

      notifyIfChanged(state.setValues(nextValues))
    },
    reset() {
      const valuesChanged = state.reset()
      const validationChanged = validation.invalidate()

      if (valuesChanged || validationChanged) notify()
    },
    subscribe: subscriptions.subscribe
  }
}
