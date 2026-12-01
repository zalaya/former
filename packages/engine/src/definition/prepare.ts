import type {
  FieldDefinition,
  FieldsDefinition,
  FieldVisibility,
  FormDefinition,
  FormValues,
  ValidationTrigger
} from '@/definition/definition'
import { assertFieldDefinition } from '@/definition/fields'
import type { Validator } from '@/validation/types'

function copyField(field: FieldDefinition): FieldDefinition {
  assertFieldDefinition(field)

  return Object.freeze({
    ...field,
    ...(field.allowedValues && { allowedValues: Object.freeze([...field.allowedValues]) })
  }) as FieldDefinition
}

function copyValidator<Values extends object, Output>(
  validator: Validator<Values, Output>
): Validator<Values, Output> {
  if (typeof validator === 'function') return validator

  const standard = validator['~standard']

  return Object.freeze({
    ...validator,
    '~standard': Object.freeze({
      ...standard,
      validate: standard.validate.bind(standard)
    })
  }) as Validator<Values, Output>
}

export function prepareDefinition<Fields extends FieldsDefinition, Output>(
  definition: FormDefinition<Fields, Output>
): { definition: FormDefinition<Fields, Output>; initialValues: FormValues<Fields> } {
  const validateOn = definition.validateOn

  if (validateOn) {
    const validTriggers = new Set<ValidationTrigger>(['blur', 'change'])
    if (
      !Array.isArray(validateOn) ||
      validateOn.some((trigger) => !validTriggers.has(trigger)) ||
      new Set(validateOn).size !== validateOn.length
    ) {
      throw new TypeError('validateOn must contain unique blur or change triggers')
    }
  }

  const fieldVisibility = definition.fieldVisibility

  if (fieldVisibility) {
    for (const [name, predicate] of Object.entries(fieldVisibility)) {
      if (!Object.hasOwn(definition.fields, name) || typeof predicate !== 'function') {
        throw new TypeError(`Invalid visibility rule for field: ${name}`)
      }
    }
  }

  const fields = Object.fromEntries(
    Object.entries(definition.fields).map(([name, field]) => [name, copyField(field)])
  ) as Fields

  const snapshot = Object.freeze({
    ...definition,
    fields: Object.freeze(fields),
    ...(fieldVisibility && {
      fieldVisibility: Object.freeze({ ...fieldVisibility }) as FieldVisibility<Fields>
    }),
    ...(validateOn && { validateOn: Object.freeze([...validateOn]) }),
    ...(definition.validation && { validation: copyValidator(definition.validation) })
  })

  const initialValues = Object.fromEntries(
    Object.entries(fields).map(([name, field]) => [name, field.initialValue])
  ) as FormValues<Fields>

  return { definition: snapshot, initialValues }
}
