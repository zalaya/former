import type {
  FieldDefinition,
  FieldsDefinition,
  FieldVisibility,
  FormValues
} from '@/definition/definition'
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
  initialValues: FormValues<Fields>,
  visibility: FieldVisibility<Fields> | undefined
) {
  let baseValues: FormValues<Fields> = { ...initialValues }
  let values: FormValues<Fields> = { ...baseValues }
  let valuesSnapshot: Readonly<FormValues<Fields>> = Object.freeze({ ...values })
  let dirty = false
  let touched: Partial<Record<keyof Fields, boolean>> = {}
  let cachedState: FormState<FormValues<Fields>> | undefined
  let fieldStates: FormState<FormValues<Fields>>['fields'] = createFieldStates()

  function createFieldStates(): FormState<FormValues<Fields>>['fields'] {
    const currentValues = Object.freeze({ ...values })

    return Object.freeze(
      Object.fromEntries(
        Object.keys(fields).map((name) => [
          name,
          Object.freeze({
            touched: touched[name as keyof Fields] === true,
            dirty: !Object.is(values[name as keyof Fields], baseValues[name as keyof Fields]),
            visible: visibility?.[name as keyof Fields]?.(currentValues) ?? true
          })
        ])
      )
    ) as FormState<FormValues<Fields>>['fields']
  }

  function getField(name: PropertyKey): FieldDefinition {
    const field = Object.hasOwn(fields, name) ? fields[name as keyof Fields] : undefined
    if (!field) throw new Error(`Unknown field: ${String(name)}`)
    return field
  }

  function updateSnapshot(): void {
    dirty = hasChanges<FormValues<Fields>>(baseValues, values)
    valuesSnapshot = Object.freeze({ ...values })
    fieldStates = createFieldStates()
  }

  function getState(): FormState<FormValues<Fields>> {
    if (cachedState?.values === valuesSnapshot) return cachedState

    cachedState = Object.freeze({ values: valuesSnapshot, dirty, fields: fieldStates })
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

  function touch<Name extends keyof Fields>(name: Name): boolean {
    getField(name)
    if (touched[name]) return false

    touched = { ...touched, [name]: true }
    fieldStates = createFieldStates()
    cachedState = undefined
    return true
  }

  function touchAll(): boolean {
    const names = Object.keys(fields) as (keyof Fields)[]
    if (names.every((name) => touched[name])) return false

    touched = Object.fromEntries(names.map((name) => [name, true])) as Partial<
      Record<keyof Fields, boolean>
    >
    fieldStates = createFieldStates()
    cachedState = undefined
    return true
  }

  function reset(): boolean {
    const valuesChanged = setValues(baseValues)
    if (Reflect.ownKeys(touched).length === 0) return valuesChanged

    touched = {}
    fieldStates = createFieldStates()
    cachedState = undefined
    return true
  }

  function replaceInitialValues(nextValues: FormValues<Fields>): void {
    const copiedValues = { ...nextValues }
    for (const name of Object.keys(fields)) {
      assertValue(getField(name), copiedValues[name as keyof Fields])
    }

    baseValues = copiedValues
    values = { ...copiedValues }
    touched = {}
    updateSnapshot()
  }

  return {
    getValue,
    getValues,
    getState,
    setValue,
    setValues,
    touch,
    touchAll,
    reset,
    replaceInitialValues
  }
}
