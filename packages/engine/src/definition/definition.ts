import type { StandardSchemaV1 } from '@standard-schema/spec'
import type { ValidationFunction, Validator } from '@/validation/types'

export type FieldValue = string | number | boolean

export interface ControlValues {
  text: string
  email: string
  textarea: string
  number: number
  checkbox: boolean
  select: string | number
}

interface FieldMetadata {
  readonly label?: string
  readonly description?: string
}

interface FieldOptions<Value extends FieldValue> extends FieldMetadata {
  readonly initialValue: Value
  readonly allowedValues?: readonly Value[]
}

type ControlledField = {
  [Control in keyof ControlValues]: FieldOptions<ControlValues[Control] & FieldValue> & {
    readonly control: Control
  }
}[keyof ControlValues]

type UncontrolledField = FieldOptions<FieldValue> & {
  readonly control?: never
}

export type FieldDefinition = ControlledField | UncontrolledField

export type FieldsDefinition = Readonly<Record<string, FieldDefinition>>

export type ValidationTrigger = 'blur' | 'change'

type Widen<Value> = Value extends string
  ? string
  : Value extends number
    ? number
    : Value extends boolean
      ? boolean
      : never

type FieldInput<Field extends FieldDefinition> = Field extends {
  readonly allowedValues: readonly (infer Value)[]
}
  ? Value
  : Widen<Field['initialValue']>

export type FormValues<Fields extends FieldsDefinition> = {
  -readonly [Name in keyof Fields]: FieldInput<Fields[Name]>
}

export type FieldVisibility<Fields extends FieldsDefinition> = Partial<{
  readonly [Name in keyof Fields]: (values: Readonly<FormValues<Fields>>) => boolean
}>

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
  readonly fieldVisibility?: FieldVisibility<Fields>
  readonly validateOn?: readonly ValidationTrigger[]
  readonly validateOnBlur?: boolean
}

interface FunctionDefinition<Fields extends FieldsDefinition, Output> {
  readonly fields: Fields & DefinitionFields<NoInfer<Fields>>
  readonly validation?: ValidationFunction<NoInfer<FormValues<Fields>>, Output>
  readonly fieldVisibility?: FieldVisibility<NoInfer<Fields>>
  readonly validateOn?: readonly ValidationTrigger[]
  readonly validateOnBlur?: boolean
}

interface SchemaDefinition<Fields extends FieldsDefinition, Schema extends StandardSchemaV1> {
  readonly fields: Fields & DefinitionFields<NoInfer<Fields>>
  readonly validation: Schema &
    (FormValues<Fields> extends StandardSchemaV1.InferInput<Schema> ? unknown : never)
  readonly fieldVisibility?: FieldVisibility<NoInfer<Fields>>
  readonly validateOn?: readonly ValidationTrigger[]
  readonly validateOnBlur?: boolean
}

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
