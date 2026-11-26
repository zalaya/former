import type { StandardSchemaV1 } from '@standard-schema/spec'
import type {
  FormDefinition,
  FormValues,
  FunctionDefinition,
  SchemaDefinition
} from '@/definition/types'
import type { FieldsDefinition } from '@/fields/types'

export function defineForm<const Fields extends FieldsDefinition, Schema extends StandardSchemaV1>(
  definition: SchemaDefinition<Fields, Schema>
): FormDefinition<Fields, StandardSchemaV1.InferOutput<Schema>>

export function defineForm<const Fields extends FieldsDefinition, Output = FormValues<Fields>>(
  definition: FunctionDefinition<Fields, Output>
): FormDefinition<Fields, Output>

export function defineForm<Fields extends FieldsDefinition>(
  definition: FormDefinition<Fields, unknown>
): FormDefinition<Fields, unknown> {
  return definition
}
