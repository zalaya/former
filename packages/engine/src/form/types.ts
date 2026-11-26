import type { FormDefinition, FormValues } from '@/definition/types'
import type { FieldsDefinition } from '@/fields/types'
import type { FormState } from '@/state/types'
import type { ValidationOutcome, ValidationState } from '@/validation/types'

export type FieldUpdate<Fields extends FieldsDefinition> = {
  [Name in keyof Fields]: [name: Name, value: FormValues<Fields>[Name]]
}[keyof Fields]

export interface FormSnapshot<Values> extends FormState<Values> {
  readonly validation: ValidationState<Values>
}

export interface FormInstance<Fields extends FieldsDefinition, Output = FormValues<Fields>> {
  readonly definition: FormDefinition<Fields, Output>
  getValue<Name extends keyof Fields>(name: Name): FormValues<Fields>[Name]
  getValues(): FormValues<Fields>
  getState(): FormSnapshot<FormValues<Fields>>
  setValue(...update: FieldUpdate<Fields>): void
  setValues(values: Partial<FormValues<Fields>>): void
  validate(): Promise<ValidationOutcome<Output>>
  reset(): void
  subscribe(listener: (state: FormSnapshot<FormValues<Fields>>) => void): () => void
}
