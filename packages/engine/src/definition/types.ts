import type { StandardSchemaV1 } from '@standard-schema/spec'
import type { FieldDefinition, FieldsDefinition } from '@/fields/types'
import type { ValidationFunction, Validator } from '@/validation/types'

type PrimitiveTypes = {
  string: string
  number: number
  boolean: boolean
}

type Widen<Value> = {
  [Kind in keyof PrimitiveTypes]: Value extends PrimitiveTypes[Kind] ? PrimitiveTypes[Kind] : never
}[keyof PrimitiveTypes]

type FieldInput<Field extends FieldDefinition> = Field extends {
  readonly allowedValues: readonly (infer Value)[]
}
  ? Value
  : Widen<Field['initialValue']>

export type FormValues<Fields extends FieldsDefinition> = {
  -readonly [Name in keyof Fields]: FieldInput<Fields[Name]>
}

type DefinitionFields<Fields extends FieldsDefinition> = Fields & {
  readonly [Name in keyof Fields]: {
    readonly initialValue: FieldInput<Fields[Name]>
  }
}

export interface FormDefinition<
  Fields extends FieldsDefinition = FieldsDefinition,
  Output = FormValues<Fields>
> {
  readonly fields: Fields
  readonly validation?: Validator<FormValues<Fields>, Output>
}

export interface FunctionDefinition<Fields extends FieldsDefinition, Output> {
  readonly fields: Fields & DefinitionFields<NoInfer<Fields>>
  readonly validation?: ValidationFunction<NoInfer<FormValues<Fields>>, Output>
}

export interface SchemaDefinition<
  Fields extends FieldsDefinition,
  Schema extends StandardSchemaV1
> {
  readonly fields: Fields & DefinitionFields<NoInfer<Fields>>
  readonly validation: Schema &
    (FormValues<Fields> extends StandardSchemaV1.InferInput<Schema> ? unknown : never)
}
