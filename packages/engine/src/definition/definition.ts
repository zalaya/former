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

export interface FieldGroup<Fields extends FieldsDefinition> {
  readonly fields: Fields
}

export interface FieldArray<Fields extends FieldsDefinition> {
  readonly array: Fields
}

export type FieldNode =
  | FieldDefinition
  | FieldGroup<FieldsDefinition>
  | FieldArray<FieldsDefinition>

export type FieldsDefinition = Readonly<Record<string, FieldNode>>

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

type FieldNodeValue<Node extends FieldNode> = Node extends FieldDefinition
  ? FieldInput<Node>
  : Node extends FieldGroup<infer Children>
    ? FormValues<Children>
    : Node extends FieldArray<infer Children>
      ? FormValues<Children>[]
      : never

export type FormValues<Fields extends FieldsDefinition> = {
  -readonly [Name in keyof Fields]: FieldNodeValue<Fields[Name]>
}

export type FieldPath<Values> = {
  [Name in keyof Values & string]: Values[Name] extends FieldValue
    ? Name
    : Values[Name] extends readonly (infer Item)[]
      ? Item extends FieldValue
        ? `${Name}[${number}]`
        : Item extends object
          ? `${Name}[${number}].${FieldPath<Item>}`
          : never
      : Values[Name] extends object
        ? `${Name}.${FieldPath<Values[Name]>}`
        : never
}[keyof Values & string]

export type FieldArrayPath<Fields extends FieldsDefinition> = {
  [Name in keyof Fields & string]: Fields[Name] extends FieldArray<FieldsDefinition>
    ? Name
    : Fields[Name] extends FieldGroup<infer Children>
      ? `${Name}.${FieldArrayPath<Children>}`
      : never
}[keyof Fields & string]

export type FieldArrayAtPath<
  Fields extends FieldsDefinition,
  Path extends string
> = Path extends `${infer Head}.${infer Tail}`
  ? Head extends keyof Fields
    ? Fields[Head] extends FieldGroup<infer Children>
      ? FieldArrayAtPath<Children, Tail>
      : never
    : never
  : Path extends keyof Fields
    ? Fields[Path] extends FieldArray<infer Children>
      ? FormValues<Children>[]
      : never
    : never

export type PathValue<Values, Path extends string> = Path extends `${infer Head}.${infer Tail}`
  ? Head extends `${infer ArrayName}[${number}]`
    ? ArrayName extends keyof Values
      ? Values[ArrayName] extends readonly (infer Item)[]
        ? PathValue<Item, Tail>
        : never
      : never
    : Head extends keyof Values
      ? PathValue<Values[Head], Tail>
      : never
  : Path extends `${infer Head}[${number}]${infer Tail}`
    ? Head extends keyof Values
      ? Values[Head] extends readonly (infer Item)[]
        ? Tail extends ''
          ? Item
          : never
        : never
      : never
    : Path extends keyof Values
      ? Values[Path]
      : never

export type FieldAtPath<
  Fields extends FieldsDefinition,
  Path extends string
> = Path extends `${infer Head}.${infer Tail}`
  ? Head extends `${infer ArrayName}[${number}]`
    ? ArrayName extends keyof Fields
      ? Fields[ArrayName] extends FieldArray<infer Children>
        ? FieldAtPath<Children, Tail>
        : never
      : never
    : Head extends keyof Fields
      ? Fields[Head] extends FieldGroup<infer Children>
        ? FieldAtPath<Children, Tail>
        : never
      : never
  : Path extends keyof Fields
    ? Fields[Path] extends FieldDefinition
      ? Fields[Path]
      : never
    : never

export type FieldVisibility<Fields extends FieldsDefinition> = Partial<
  Record<FieldPath<FormValues<Fields>>, (values: Readonly<FormValues<Fields>>) => boolean>
>

type DefinitionFields<Fields extends FieldsDefinition> = Fields & {
  readonly [Name in keyof Fields]: Fields[Name] extends FieldDefinition
    ? { readonly initialValue: FieldInput<Fields[Name]> }
    : Fields[Name] extends FieldGroup<infer Children>
      ? { readonly fields: DefinitionFields<Children> }
      : Fields[Name] extends FieldArray<infer Children>
        ? { readonly array: DefinitionFields<Children> }
        : never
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
