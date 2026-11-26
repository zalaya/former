import type { CheckedFields } from '@/definition/inference'
import type { FormDefinition } from '@/definition/types'
import type { FieldsDefinition } from '@/fields/types'

export function defineForm<const Fields extends FieldsDefinition>(
  definition: FormDefinition<Fields> & { readonly fields: CheckedFields<NoInfer<Fields>> }
): FormDefinition<Fields> {
  return definition
}
