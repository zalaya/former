import type { FieldDefinition, FieldsDefinition, FormValues } from '@/definition/definition'
import { assertValue } from '@/definition/fields'
import type { FormState } from '@/form/types'

function hasChanges<Values extends object>(values: Values, nextValues: Partial<Values>): boolean {
  return Reflect.ownKeys(nextValues).some((key) => {
    const name = key as keyof Values
    return !Object.is(values[name], nextValues[name])
  })
}

export function createFormStore<Fields extends FieldsDefinition>(
  fields: Fields,
  initialValues: FormValues<Fields>
) {
  let values: FormValues<Fields> = { ...initialValues }
  let valuesSnapshot: Readonly<FormValues<Fields>> = Object.freeze({ ...values })
  let dirty = false
  let cachedState: FormState<FormValues<Fields>> | undefined

  function getField(name: PropertyKey): FieldDefinition {
    const field = Object.hasOwn(fields, name) ? fields[name as keyof Fields] : undefined
    if (!field) throw new Error(`Unknown field: ${String(name)}`)
    return field
  }

  function updateSnapshot(): void {
    dirty = hasChanges<FormValues<Fields>>(initialValues, values)
    valuesSnapshot = Object.freeze({ ...values })
  }

  function getState(): FormState<FormValues<Fields>> {
    if (cachedState?.values === valuesSnapshot) return cachedState

    cachedState = Object.freeze({ values: valuesSnapshot, dirty })
    return cachedState
  }

  function getValue<Name extends keyof Fields>(name: Name): FormValues<Fields>[Name] {
    getField(name)
    return values[name]
  }

  function getValues(): FormValues<Fields> {
    return { ...values }
  }

  function setValue<Name extends keyof Fields>(
    name: Name,
    value: FormValues<Fields>[Name]
  ): boolean {
    assertValue(getField(name), value)
    if (Object.is(values[name], value)) return false

    values = { ...values, [name]: value }
    updateSnapshot()
    return true
  }

  function setValues(updates: Partial<FormValues<Fields>>): boolean {
    const nextValues = { ...updates }
    for (const name of Reflect.ownKeys(nextValues)) {
      assertValue(getField(name), Reflect.get(nextValues, name))
    }

    if (!hasChanges(values, nextValues)) return false

    values = { ...values, ...nextValues }
    updateSnapshot()
    return true
  }

  function reset(): boolean {
    return setValues(initialValues)
  }

  return { getValue, getValues, getState, setValue, setValues, reset }
}
