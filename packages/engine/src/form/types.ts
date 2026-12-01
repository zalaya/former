import type {
  FieldDefinition,
  FieldsDefinition,
  FormDefinition,
  FormValues
} from '@/definition/definition'
import type { ValidationIssue, ValidationOutcome, ValidationState } from '@/validation/types'

export interface FormState<Values> {
  readonly values: Readonly<Values>
  readonly dirty: boolean
  readonly fields: Readonly<{ [Name in keyof Values]: FieldState }>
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
  [Name in keyof Fields]: [name: Name, value: FormValues<Fields>[Name]]
}[keyof Fields]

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
  readonly fieldErrors: Readonly<Partial<Record<keyof Values, readonly string[]>>>
  readonly formErrors: readonly string[]
}

export interface ServerErrorInput<Values> {
  readonly fieldErrors?: Readonly<Partial<Record<keyof Values, readonly string[]>>>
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
  getValue<Name extends keyof Fields>(name: Name): FormValues<Fields>[Name]
  getValues(): FormValues<Fields>
  getState(): FormSnapshot<FormValues<Fields>>
  setValue(...update: FieldUpdate<Fields>): Promise<ValidationOutcome<Output> | undefined>
  setValues(values: Partial<FormValues<Fields>>): Promise<ValidationOutcome<Output> | undefined>
  field<Name extends keyof Fields>(
    name: Name
  ): FieldController<FormValues<Fields>[Name], Output, Fields[Name]>
  touch<Name extends keyof Fields>(name: Name): void
  blur<Name extends keyof Fields>(name: Name): Promise<ValidationOutcome<Output> | undefined>
  validateField<Name extends keyof Fields>(name: Name): Promise<ValidationOutcome<Output>>
  setServerErrors(errors: ServerErrorInput<FormValues<Fields>>): void
  clearServerErrors(name?: keyof Fields): void
  validate(): Promise<ValidationOutcome<Output>>
  submit(handler: SubmitHandler<Output>): Promise<SubmissionOutcome>
  initialize(
    loader: () => FormValues<Fields> | Promise<FormValues<Fields>>
  ): Promise<{ readonly status: 'initialized' } | { readonly status: 'stale' }>
  reset(): void
  subscribe(listener: (state: FormSnapshot<FormValues<Fields>>) => void): () => void
}
