import type {
  FieldArrayAtPath,
  FieldArrayPath,
  FieldAtPath,
  FieldDefinition,
  FieldPath,
  FieldsDefinition,
  FieldValue,
  FormDefinition,
  FormValues,
  PathValue
} from '@/definition/definition'
import type { ValidationIssue, ValidationOutcome, ValidationState } from '@/validation/types'

export interface FormState<Values> {
  readonly values: Readonly<Values>
  readonly dirty: boolean
  readonly fields: Readonly<Record<FieldPath<Values>, FieldState>>
}

export interface FieldState {
  readonly touched: boolean
  readonly dirty: boolean
  readonly visible: boolean
}

export interface FieldControllerState<Value> extends FieldState {
  readonly value: Value
  readonly errors: readonly string[]
  readonly serverErrors: readonly string[]
  readonly error: string | undefined
  readonly serverError: string | undefined
  readonly invalid: boolean
  readonly showError: boolean
}

export interface FieldController<
  Value,
  Output,
  Definition extends FieldDefinition = FieldDefinition
> {
  readonly name: string
  readonly definition: Definition
  readonly state: FieldControllerState<Value>
  setValue(value: Value): Promise<ValidationOutcome<Output> | undefined>
  touch(): void
  blur(): Promise<ValidationOutcome<Output> | undefined>
}

export type FieldUpdate<Fields extends FieldsDefinition> = {
  [Name in FieldPath<FormValues<Fields>>]: [name: Name, value: PathValue<FormValues<Fields>, Name>]
}[FieldPath<FormValues<Fields>>]

export type FormValuesUpdate<Values> = {
  [Name in keyof Values]?: Values[Name] extends FieldValue
    ? Values[Name]
    : Values[Name] extends readonly unknown[]
      ? Values[Name]
      : Values[Name] extends object
        ? FormValuesUpdate<Values[Name]>
        : Values[Name]
}

export interface FieldArrayItemState {
  readonly id: string
  readonly index: number
}

export interface FieldArrayController<Item, Output> {
  readonly items: readonly FieldArrayItemState[]
  append(value?: Item): Promise<ValidationOutcome<Output> | undefined>
  remove(id: string): Promise<ValidationOutcome<Output> | undefined>
  move(id: string, index: number): Promise<ValidationOutcome<Output> | undefined>
}

export interface FormSnapshot<Values> extends FormState<Values> {
  readonly validation: ValidationState<Values>
  readonly serverErrors: ServerErrors<Values>
  readonly initialization: InitializationState
  readonly submission: SubmissionState
}

export interface InitializationState {
  readonly status: 'idle' | 'loading' | 'ready' | 'error'
  readonly error: unknown
}

export interface ServerErrors<Values> {
  readonly fieldErrors: Readonly<Partial<Record<FieldPath<Values>, readonly string[]>>>
  readonly formErrors: readonly string[]
}

export interface ServerErrorInput<Values> {
  readonly fieldErrors?: Readonly<Partial<Record<FieldPath<Values>, readonly string[]>>>
  readonly formErrors?: readonly string[]
}

export interface SubmissionState {
  readonly status: 'idle' | 'submitting' | 'submitted'
}

export type SubmissionOutcome =
  | { readonly status: 'submitted' }
  | { readonly status: 'invalid'; readonly issues: readonly ValidationIssue[] }
  | { readonly status: 'stale' }

export type SubmitHandler<Output> = (value: Output) => void | Promise<void>

export interface FormInstance<Fields extends FieldsDefinition, Output = FormValues<Fields>> {
  readonly definition: FormDefinition<Fields, Output>
  getValue<Name extends FieldPath<FormValues<Fields>>>(
    name: Name
  ): PathValue<FormValues<Fields>, Name>
  getValues(): FormValues<Fields>
  getState(): FormSnapshot<FormValues<Fields>>
  setValue(...update: FieldUpdate<Fields>): Promise<ValidationOutcome<Output> | undefined>
  setValues(
    values: FormValuesUpdate<FormValues<Fields>>
  ): Promise<ValidationOutcome<Output> | undefined>
  field<Name extends FieldPath<FormValues<Fields>>>(
    name: Name
  ): FieldController<PathValue<FormValues<Fields>, Name>, Output, FieldAtPath<Fields, Name>>
  array<Name extends FieldArrayPath<Fields>>(
    name: Name
  ): FieldArrayController<FieldArrayAtPath<Fields, Name>[number], Output>
  touch<Name extends FieldPath<FormValues<Fields>>>(name: Name): void
  blur<Name extends FieldPath<FormValues<Fields>>>(
    name: Name
  ): Promise<ValidationOutcome<Output> | undefined>
  validateField<Name extends FieldPath<FormValues<Fields>>>(
    name: Name
  ): Promise<ValidationOutcome<Output>>
  setServerErrors(errors: ServerErrorInput<FormValues<Fields>>): void
  clearServerErrors(name?: FieldPath<FormValues<Fields>>): void
  validate(): Promise<ValidationOutcome<Output>>
  submit(handler: SubmitHandler<Output>): Promise<SubmissionOutcome>
  initialize(
    loader: () => FormValues<Fields> | Promise<FormValues<Fields>>
  ): Promise<{ readonly status: 'initialized' } | { readonly status: 'stale' }>
  reset(): void
  subscribe(listener: (state: FormSnapshot<FormValues<Fields>>) => void): () => void
}
