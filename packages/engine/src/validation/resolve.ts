import type { ValidationResult, Validator } from '@/validation/types'

export function resolveValidation<Values extends object, Output>(
  validator: Validator<Values, Output> | undefined,
  values: Values
): ValidationResult<Output> | Promise<ValidationResult<Output>> {
  if (!validator) return { value: values as unknown as Output }

  const input = Object.freeze(values)

  if ('~standard' in validator) return validator['~standard'].validate(input)

  return validator(input)
}
