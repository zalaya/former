import type { FieldDefinition } from '@/fields/types'

const controlTypes: Readonly<Record<string, readonly string[]>> = {
  text: ['string'],
  email: ['string'],
  textarea: ['string'],
  number: ['number'],
  checkbox: ['boolean'],
  select: ['string', 'number']
}

function assertPrimitive(value: unknown): void {
  if (
    typeof value !== 'string' &&
    typeof value !== 'boolean' &&
    !(typeof value === 'number' && Number.isFinite(value))
  ) {
    throw new TypeError('Field values must be strings, finite numbers, or booleans')
  }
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

  if (field.control && Object.hasOwn(controlTypes, field.control)) {
    const types = controlTypes[field.control]

    if (!types?.includes(typeof field.initialValue)) {
      throw new TypeError('Control does not support the initial value type')
    }
  }

  if (field.allowedValues) {
    if (field.allowedValues.length === 0) {
      throw new TypeError('allowedValues must not be empty')
    }

    for (const value of field.allowedValues) {
      assertPrimitive(value)

      const types =
        field.control && Object.hasOwn(controlTypes, field.control)
          ? controlTypes[field.control]
          : undefined

      if (types && !types.includes(typeof value)) {
        throw new TypeError('Control does not support an allowed value type')
      }
    }
  }

  assertValue(field, field.initialValue)
}
