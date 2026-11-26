export interface FormState<Values> {
  readonly values: Readonly<Values>
  readonly dirty: boolean
}
