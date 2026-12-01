import type {
  FieldDefinition,
  FieldGroup,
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

function isFieldGroup(node: unknown): node is FieldGroup<FieldsDefinition> {
  return typeof node === 'object' && node !== null && 'fields' in node
}

function copyFields(
  fields: FieldsDefinition,
  flatFields: Record<string, FieldDefinition>,
  prefix = ''
): FieldsDefinition {
  return Object.freeze(
    Object.fromEntries(
      Object.entries(fields).map(([name, node]) => {
        const path = prefix ? `${prefix}.${name}` : name
        if (isFieldGroup(node)) {
          return [name, Object.freeze({ fields: copyFields(node.fields, flatFields, path) })]
        }

        const field = copyField(node)
        flatFields[path] = field
        return [name, field]
      })
    )
  )
}

function getInitialValues(fields: FieldsDefinition): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(fields).map(([name, node]) => [
      name,
      isFieldGroup(node) ? getInitialValues(node.fields) : node.initialValue
    ])
  )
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
): {
  definition: FormDefinition<Fields, Output>
  initialValues: FormValues<Fields>
  fieldDefinitions: Readonly<Record<string, FieldDefinition>>
} {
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

  const fieldDefinitions: Record<string, FieldDefinition> = {}
  const fields = copyFields(definition.fields, fieldDefinitions) as Fields
  const fieldVisibility = definition.fieldVisibility

  if (fieldVisibility) {
    for (const [name, predicate] of Object.entries(fieldVisibility)) {
      if (!Object.hasOwn(fieldDefinitions, name) || typeof predicate !== 'function') {
        throw new TypeError(`Invalid visibility rule for field: ${name}`)
      }
    }
  }

  const snapshot = Object.freeze({
    ...definition,
    fields,
    ...(fieldVisibility && {
      fieldVisibility: Object.freeze({ ...fieldVisibility }) as FieldVisibility<Fields>
    }),
    ...(validateOn && { validateOn: Object.freeze([...validateOn]) }),
    ...(definition.validation && { validation: copyValidator(definition.validation) })
  })

  const initialValues = getInitialValues(fields) as FormValues<Fields>

  return { definition: snapshot, initialValues, fieldDefinitions: Object.freeze(fieldDefinitions) }
}
