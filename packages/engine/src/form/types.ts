import type { FormValues } from '@/definition/inference'
import type { FormDefinition } from '@/definition/types'
import type { FieldsDefinition } from '@/fields/types'
import type { FormState } from '@/state/types'

export type FieldUpdate<Fields extends FieldsDefinition> = {
  [Name in keyof Fields]: [name: Name, value: FormValues<Fields>[Name]]
}[keyof Fields]

export interface FormInstance<Fields extends FieldsDefinition> {
  readonly definition: FormDefinition<Fields>
  getValue<Name extends keyof Fields>(name: Name): FormValues<Fields>[Name]
  getValues(): FormValues<Fields>
  getState(): FormState<FormValues<Fields>>
  setValue(...update: FieldUpdate<Fields>): void
  setValues(values: Partial<FormValues<Fields>>): void
  reset(): void
  subscribe(listener: (state: FormState<FormValues<Fields>>) => void): () => void
}
