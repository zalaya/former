import type { FormValues } from '@/definition/inference'
import { getInitialValues } from '@/definition/initial-values'
import { copyDefinition } from '@/definition/snapshot'
import type { FormDefinition } from '@/definition/types'
import type { FieldsDefinition } from '@/fields/types'
import { assertValue } from '@/fields/validation'
import type { FormInstance } from '@/form/types'
import { createState } from '@/state/create-state'
import type { FormState } from '@/state/types'
import { assertField } from '@/state/values'
import { createSubscriptions } from '@/subscriptions/create-subscriptions'

export function createForm<Fields extends FieldsDefinition>(
  definition: FormDefinition<Fields>
): FormInstance<Fields> {
  const snapshot = copyDefinition(definition)
  const state = createState(getInitialValues(snapshot.fields))
  const subscriptions = createSubscriptions<FormState<FormValues<Fields>>>()

  function assertUpdate(name: PropertyKey, value: unknown): void {
    assertField(snapshot.fields, name)

    const field = snapshot.fields[name as keyof Fields]

    if (!field) throw new Error(`Unknown field: ${String(name)}`)

    assertValue(field, value)
  }

  function notifyIfChanged(changed: boolean): void {
    if (changed) subscriptions.notify(state.getState())
  }

  return {
    definition: snapshot,
    getValue: state.getValue,
    getValues: state.getValues,
    getState: state.getState,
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
      notifyIfChanged(state.reset())
    },
    subscribe: subscriptions.subscribe
  }
}
