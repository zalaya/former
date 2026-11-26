function getKeys<Values extends object>(values: Values): (keyof Values)[] {
  return Object.keys(values) as (keyof Values)[]
}

export function assertField(values: object, name: PropertyKey): void {
  if (!Object.hasOwn(values, name)) {
    throw new Error(`Unknown field: ${String(name)}`)
  }
}

export function assertFields<Values extends object>(
  values: Values,
  nextValues: Partial<Values>
): void {
  for (const name of getKeys(nextValues)) assertField(values, name)
}

export function hasChanges<Values extends object>(
  values: Values,
  nextValues: Partial<Values>
): boolean {
  return getKeys(nextValues).some((name) => !Object.is(values[name], nextValues[name]))
}
