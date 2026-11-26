import type { FormValues } from '@/definition/inference'
import type { FieldsDefinition } from '@/fields/types'

export function getInitialValues<Fields extends FieldsDefinition>(
  fields: Fields
): FormValues<Fields> {
  return Object.fromEntries(
    Object.entries(fields).map(([name, field]) => [name, field.initialValue])
  ) as FormValues<Fields>
}
