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
