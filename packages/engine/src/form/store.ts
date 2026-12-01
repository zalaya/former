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
  return getPathSegments(path).reduce<unknown>((current, segment) => {
    if (typeof current !== 'object' || current === null) return undefined
    return Reflect.get(current, segment)
  }, values) as PathValue<Values, Path>
}

function getPathSegments(path: string): (string | number)[] {
  return [...path.matchAll(/([^[.\]]+)|\[(\d+)\]/g)].map(([, property, index]) =>
    index === undefined ? (property ?? '') : Number(index)
  )
}

function setPathValue<Values>(values: Values, path: string, value: unknown): Values {
  const segments = getPathSegments(path)

  function update(current: unknown, offset: number): unknown {
    const segment = segments[offset]
    if (segment === undefined) return current
    const nextSegment = segments[offset + 1]
    const source = Array.isArray(current)
      ? [...current]
      : { ...((current ?? {}) as Record<string, unknown>) }
    const child = Reflect.get(source, segment)
    const nextValue =
      offset === segments.length - 1
        ? value
        : update(child ?? (typeof nextSegment === 'number' ? [] : {}), offset + 1)

    Reflect.set(source, segment, nextValue)
    return source
  }

  return update(values, 0) as Values
}

function flattenValues(value: object, prefix = ''): [string, unknown][] {
  return Object.entries(value).flatMap(([key, child]) => {
    const path = prefix ? (Array.isArray(value) ? `${prefix}[${key}]` : `${prefix}.${key}`) : key
    if (Array.isArray(child)) return [[path, child]]
    if (typeof child === 'object' && child !== null) return flattenValues(child, path)
    return [[path, child]]
  })
}

function getFieldPathValues(value: object, prefix = ''): [string, unknown][] {
  return Object.entries(value).flatMap(([key, child]) => {
    const path = prefix ? (Array.isArray(value) ? `${prefix}[${key}]` : `${prefix}.${key}`) : key
    if (typeof child === 'object' && child !== null) return getFieldPathValues(child, path)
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
    const templateName = name.replace(/\[\d+\]/g, '[]')
    const field = fields[name] ?? fields[templateName]
    if (!field) throw new Error(`Unknown field: ${name}`)
    return field
  }

  function createFieldStates(): FormState<Values>['fields'] {
    const currentValues = freezeValue(copyValue(values))

    return Object.freeze(
      Object.fromEntries(
        getFieldPathValues(values).map(([name]) => [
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
    const fieldNames = new Set(getFieldPathValues(values).map(([name]) => name))
    touched = Object.fromEntries(
      Object.entries(touched).filter(([name, isTouched]) => isTouched && fieldNames.has(name))
    ) as Partial<Record<Name, boolean>>
    dirty = getFieldPathValues(values).some(
      ([name]) => !Object.is(getPathValue(values, name), getPathValue(baseValues, name))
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

  function getArrayValues(name: string): Record<string, unknown>[] {
    const items = getPathValue(values, name)
    if (!Array.isArray(items)) throw new Error(`Unknown field array: ${name}`)
    return items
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
      if (Array.isArray(value)) {
        for (const [path, itemValue] of getFieldPathValues(value, name)) {
          assertValue(getField(path), itemValue)
        }
      } else {
        assertValue(getField(name), value)
      }
    }

    const changed = entries.some(([name, value]) => !Object.is(getPathValue(values, name), value))
    if (!changed) return false

    values = entries.reduce(
      (nextValues, [name, value]) => setPathValue(nextValues, name, copyValue(value)),
      values
    )
    updateSnapshot()
    return true
  }

  function setArrayValues(
    name: string,
    items: readonly Record<string, unknown>[],
    mapIndex?: (index: number) => number | undefined
  ): boolean {
    const currentItems = getPathValue(values, name) as unknown[]
    if (currentItems === items) return false

    for (const [path, value] of getFieldPathValues(items, name)) {
      assertValue(getField(path), value)
    }

    if (mapIndex) {
      touched = Object.fromEntries(
        Object.entries(touched).flatMap(([path, isTouched]) => {
          if (!path.startsWith(`${name}[`)) return [[path, isTouched]]

          const match = path.slice(name.length).match(/^\[(\d+)\](.*)$/)
          if (!match) return [[path, isTouched]]

          const nextIndex = mapIndex(Number(match[1]))
          return nextIndex === undefined ? [] : [[`${name}[${nextIndex}]${match[2]}`, isTouched]]
        })
      ) as Partial<Record<Name, boolean>>
    }

    values = setPathValue(values, name, items)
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
    const names = getFieldPathValues(values).map(([name]) => name as Name)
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
    for (const [name, value] of getFieldPathValues(copiedValues)) {
      assertValue(getField(name), value)
    }

    baseValues = copiedValues
    values = copyValue(copiedValues)
    touched = {}
    updateSnapshot()
  }

  return {
    getValue,
    getValues,
    getArrayValues,
    getState,
    setValue,
    setValues,
    setArrayValues,
    touch,
    touchAll,
    reset,
    replaceInitialValues
  }
}
