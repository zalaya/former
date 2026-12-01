import type {
  FieldDefinition,
  FieldPath,
  FieldsDefinition,
  FieldVisibility,
  FormValues,
  PathValue
} from '@/definition/definition'
import { assertValue } from '@/definition/fields'
import type { FormState, FormValuesUpdate } from '@/form/types'

function copyValue<Value>(value: Value): Value {
  if (typeof value !== 'object' || value === null) return value

  if (Array.isArray(value)) return value.map(copyValue) as Value

  return Object.fromEntries(
    Object.entries(value).map(([key, child]) => [key, copyValue(child)])
  ) as Value
}

function freezeValue<Value>(value: Value): Value {
  if (typeof value !== 'object' || value === null || Object.isFrozen(value)) return value

  for (const child of Object.values(value)) freezeValue(child)
  return Object.freeze(value)
}

function getPathValue<Values, Path extends string>(
  values: Values,
  path: Path
): PathValue<Values, Path> {
  return path.split('.').reduce<unknown>((current, segment) => {
    if (typeof current !== 'object' || current === null) return undefined
    return Reflect.get(current, segment)
  }, values) as PathValue<Values, Path>
}

function setPathValue<Values>(values: Values, path: string, value: unknown): Values {
  const [head, ...tail] = path.split('.') as [string, ...string[]]
  const current = values as Record<string, unknown>

  return {
    ...current,
    [head]: tail.length
      ? setPathValue(current[head] as Record<string, unknown>, tail.join('.'), value)
      : value
  } as Values
}

function flattenValues(value: object, prefix = ''): [string, unknown][] {
  return Object.entries(value).flatMap(([key, child]) => {
    const path = prefix ? `${prefix}.${key}` : key
    if (typeof child === 'object' && child !== null && !Array.isArray(child)) {
      return flattenValues(child, path)
    }

    return [[path, child]]
  })
}

export function createFormStore<Fields extends FieldsDefinition>(
  fields: Readonly<Record<string, FieldDefinition>>,
  initialValues: FormValues<Fields>,
  visibility: FieldVisibility<Fields> | undefined
) {
  type Values = FormValues<Fields>
  type Name = FieldPath<Values>

  let baseValues = copyValue(initialValues)
  let values = copyValue(baseValues)
  let valuesSnapshot = freezeValue(copyValue(values)) as Readonly<Values>
  let dirty = false
  let touched: Partial<Record<Name, boolean>> = {}
  let cachedState: FormState<Values> | undefined
  let fieldStates: FormState<Values>['fields'] = createFieldStates()

  function getField(name: string): FieldDefinition {
    const field = fields[name]
    if (!field) throw new Error(`Unknown field: ${name}`)
    return field
  }

  function createFieldStates(): FormState<Values>['fields'] {
    const currentValues = freezeValue(copyValue(values))

    return Object.freeze(
      Object.fromEntries(
        Object.keys(fields).map((name) => [
          name,
          Object.freeze({
            touched: touched[name as Name] === true,
            dirty: !Object.is(getPathValue(values, name), getPathValue(baseValues, name)),
            visible: visibility?.[name as Name]?.(currentValues) ?? true
          })
        ])
      )
    ) as FormState<Values>['fields']
  }

  function updateSnapshot(): void {
    dirty = Object.keys(fields).some(
      (name) => !Object.is(getPathValue(values, name), getPathValue(baseValues, name))
    )
    valuesSnapshot = freezeValue(copyValue(values)) as Readonly<Values>
    fieldStates = createFieldStates()
  }

  function getState(): FormState<Values> {
    if (cachedState?.values === valuesSnapshot) return cachedState

    cachedState = Object.freeze({ values: valuesSnapshot, dirty, fields: fieldStates })
    return cachedState
  }

  function getValue<Path extends Name>(name: Path): PathValue<Values, Path> {
    getField(name)
    return getPathValue(values, name)
  }

  function getValues(): Values {
    return copyValue(values)
  }

  function setValue<Path extends Name>(name: Path, value: PathValue<Values, Path>): boolean {
    assertValue(getField(name), value)
    if (Object.is(getPathValue(values, name), value)) return false

    values = setPathValue(values, name, value)
    updateSnapshot()
    return true
  }

  function setValues(updates: FormValuesUpdate<Values>): boolean {
    const entries = flattenValues(updates)
    for (const [name, value] of entries) {
      assertValue(getField(name), value)
    }

    const changed = entries.some(([name, value]) => !Object.is(getPathValue(values, name), value))
    if (!changed) return false

    values = entries.reduce(
      (nextValues, [name, value]) => setPathValue(nextValues, name, value),
      values
    )
    updateSnapshot()
    return true
  }

  function touch(name: Name): boolean {
    getField(name)
    if (touched[name]) return false

    touched = { ...touched, [name]: true }
    fieldStates = createFieldStates()
    cachedState = undefined
    return true
  }

  function touchAll(): boolean {
    const names = Object.keys(fields) as Name[]
    if (names.every((name) => touched[name])) return false

    touched = Object.fromEntries(names.map((name) => [name, true])) as Partial<
      Record<Name, boolean>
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

  function replaceInitialValues(nextValues: Values): void {
    const copiedValues = copyValue(nextValues)
    for (const name of Object.keys(fields)) {
      assertValue(getField(name), getPathValue(copiedValues, name))
    }

    baseValues = copiedValues
    values = copyValue(copiedValues)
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
