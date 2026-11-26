import type { FieldDefinition, FieldsDefinition } from '@/fields/types'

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

type CheckedField<Field extends FieldDefinition> = Field extends {
  readonly allowedValues: readonly (infer Value)[]
}
  ? Field['initialValue'] extends Value
    ? unknown
    : never
  : unknown

export type CheckedFields<Fields extends FieldsDefinition> = {
  [Name in keyof Fields]: CheckedField<Fields[Name]>
}

export type FormValues<Fields extends FieldsDefinition> = {
  -readonly [Name in keyof Fields]: FieldInput<Fields[Name]>
}
