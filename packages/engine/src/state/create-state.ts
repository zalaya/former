import type { FormState } from '@/state/types'
import { assertField, assertFields, hasChanges } from '@/state/values'

export function createState<Values extends object>(initialValues: Values) {
  let values = { ...initialValues }
  let snapshot = createSnapshot()

  function createSnapshot(): FormState<Values> {
    return Object.freeze({
      values: Object.freeze({ ...values }),
      dirty: hasChanges(initialValues, values)
    })
  }

  function getValues(): Values {
    return { ...values }
  }

  function getValue<Name extends keyof Values>(name: Name): Values[Name] {
    assertField(initialValues, name)

    return values[name]
  }

  function getState(): FormState<Values> {
    return snapshot
  }

  function setValues(nextValues: Partial<Values>): boolean {
    assertFields(initialValues, nextValues)

    if (!hasChanges(values, nextValues)) return false

    values = { ...values, ...nextValues }
    snapshot = createSnapshot()

    return true
  }

  function setValue<Name extends keyof Values>(name: Name, value: Values[Name]): boolean {
    assertField(initialValues, name)

    if (Object.is(values[name], value)) return false

    values = { ...values, [name]: value }
    snapshot = createSnapshot()

    return true
  }

  function reset(): boolean {
    return setValues(initialValues)
  }

  return { getValue, getValues, getState, setValue, setValues, reset }
}
