import type { FormDefinition } from '@/definition/types'
import type { FieldDefinition, FieldsDefinition } from '@/fields/types'
import { assertFieldDefinition } from '@/fields/validation'

function copyField(field: FieldDefinition): FieldDefinition {
  assertFieldDefinition(field)

  return Object.freeze({
    ...field,
    ...(field.allowedValues ? { allowedValues: Object.freeze([...field.allowedValues]) } : {})
  }) as FieldDefinition
}

export function copyDefinition<Fields extends FieldsDefinition, Output>(
  definition: FormDefinition<Fields, Output>
): FormDefinition<Fields, Output> {
  const fields = Object.fromEntries(
    Object.entries(definition.fields).map(([name, field]) => [name, copyField(field)])
  ) as Fields

  return Object.freeze({ ...definition, fields: Object.freeze(fields) })
}
