import type { FieldsDefinition } from '@/fields/types'

export interface FormDefinition<Fields extends FieldsDefinition = FieldsDefinition> {
  readonly fields: Fields
}
