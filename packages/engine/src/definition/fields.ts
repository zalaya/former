import type { FieldDefinition } from '@/definition/definition'

const controlTypes: Readonly<Record<string, readonly string[]>> = {
  text: ['string'],
  email: ['string'],
  textarea: ['string'],
  number: ['number'],
  checkbox: ['boolean'],
  select: ['string', 'number']
}

function getControlTypes(control: string | undefined): readonly string[] | undefined {
  if (control === undefined || !Object.hasOwn(controlTypes, control)) return undefined
  return controlTypes[control]
}

function assertPrimitive(value: unknown): void {
  if (typeof value === 'string' || typeof value === 'boolean' || Number.isFinite(value)) return
  throw new TypeError('Field values must be strings, finite numbers, or booleans')
}

export function assertValue(field: FieldDefinition, value: unknown): void {
  assertPrimitive(value)

  if (!field.allowedValues && typeof value !== typeof field.initialValue) {
    throw new TypeError('Field value does not match its initial value type')
  }

  if (field.allowedValues && !field.allowedValues.some((allowed) => Object.is(allowed, value))) {
    throw new TypeError('Field value is not included in allowedValues')
  }
}

export function assertFieldDefinition(field: FieldDefinition): void {
  assertPrimitive(field.initialValue)
  const controlTypesForField = getControlTypes(field.control)

  if (controlTypesForField && !controlTypesForField.includes(typeof field.initialValue)) {
    throw new TypeError('Control does not support the initial value type')
  }

  if (field.allowedValues) {
    if (field.allowedValues.length === 0) {
      throw new TypeError('allowedValues must not be empty')
    }

    for (const value of field.allowedValues) {
      assertPrimitive(value)

      if (controlTypesForField && !controlTypesForField.includes(typeof value)) {
        throw new TypeError('Control does not support an allowed value type')
      }
    }
  }

  assertValue(field, field.initialValue)
}
