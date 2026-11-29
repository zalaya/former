import type { FieldsDefinition, FormDefinition, FormValues } from '@/definition/definition'
import type { ValidationIssue, ValidationOutcome, ValidationState } from '@/validation/types'

export interface FormState<Values> {
  readonly values: Readonly<Values>
  readonly dirty: boolean
}

export type FieldUpdate<Fields extends FieldsDefinition> = {
  [Name in keyof Fields]: [name: Name, value: FormValues<Fields>[Name]]
}[keyof Fields]

export interface FormSnapshot<Values> extends FormState<Values> {
  readonly validation: ValidationState<Values>
  readonly submission: SubmissionState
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
  setValue(...update: FieldUpdate<Fields>): void
  setValues(values: Partial<FormValues<Fields>>): void
  validate(): Promise<ValidationOutcome<Output>>
  submit(handler: SubmitHandler<Output>): Promise<SubmissionOutcome>
  reset(): void
  subscribe(listener: (state: FormSnapshot<FormValues<Fields>>) => void): () => void
}
