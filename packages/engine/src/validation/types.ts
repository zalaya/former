import type { StandardSchemaV1 } from '@standard-schema/spec'
import type { FieldPath } from '@/definition/definition'

export type ValidationIssue = StandardSchemaV1.Issue

export type ValidationResult<Output> = StandardSchemaV1.Result<Output>

export type ValidationFunction<Input, Output = Input> = (
  values: Readonly<Input>
) => ValidationResult<Output> | Promise<ValidationResult<Output>>

export type Validator<Input, Output = Input> =
  | StandardSchemaV1<unknown, Output>
  | ValidationFunction<Input, Output>

export type ValidationErrors<Values> = Readonly<
  Partial<Record<FieldPath<Values>, readonly string[]>>
>

export interface ValidationMessages<Values> {
  readonly fieldErrors: ValidationErrors<Values>
  readonly formErrors: readonly string[]
}

export interface ValidationState<Values> extends ValidationMessages<Values> {
  readonly status: 'idle' | 'validating' | 'valid' | 'invalid'
}

export type ValidationOutcome<Output> =
  | { readonly status: 'valid'; readonly value: Output }
  | { readonly status: 'invalid'; readonly issues: readonly ValidationIssue[] }
  | { readonly status: 'stale' }
