import { groupIssues } from '@/validation/errors'
import type {
  ValidationOutcome,
  ValidationResult,
  ValidationState,
  Validator
} from '@/validation/types'

function emptyState<Values>(
  status: ValidationState<Values>['status'] = 'idle'
): ValidationState<Values> {
  return Object.freeze({
    status,
    fieldErrors: Object.freeze({}),
    formErrors: Object.freeze([])
  })
}

function resolveValidation<Values extends object, Output>(
  validator: Validator<Values, Output> | undefined,
  values: Values
): ValidationResult<Output> | Promise<ValidationResult<Output>> {
  if (!validator) return { value: values as unknown as Output }

  const input = { ...values }

  if ('~standard' in validator) return validator['~standard'].validate(input)

  return validator(Object.freeze(input))
}

export function createValidation<Values extends object, Output>(
  validator: Validator<Values, Output> | undefined,
  notify: () => void
) {
  let revision = 0
  let state = emptyState<Values>()

  function getState(): ValidationState<Values> {
    return state
  }

  function invalidate(): boolean {
    revision++

    if (state.status === 'idle') return false

    state = emptyState<Values>()
    return true
  }

  function remapFieldErrors(mapPath: (path: string) => string | undefined): boolean {
    revision++
    if (state.status === 'validating') {
      state = emptyState()
      return true
    }

    const fieldErrors = Object.fromEntries(
      Object.entries(state.fieldErrors).flatMap(([path, messages]) => {
        const nextPath = mapPath(path)
        return nextPath === undefined ? [] : [[nextPath, messages]]
      })
    ) as ValidationState<Values>['fieldErrors']
    state = Object.freeze({
      ...state,
      fieldErrors: Object.freeze(fieldErrors)
    })
    return true
  }

  function notifyAfterFailure(validationError: unknown): never {
    try {
      notify()
    } catch (notificationError) {
      throw new AggregateError(
        [validationError, notificationError],
        'Validation and subscriber failures'
      )
    }

    throw validationError
  }

  function restoreIdleAfterFailure(validationError: unknown): never {
    state = emptyState<Values>()
    notifyAfterFailure(validationError)
  }

  async function validate(values: Values): Promise<ValidationOutcome<Output>> {
    const current = ++revision
    state = Object.freeze({ ...state, status: 'validating' })

    try {
      notify()
    } catch (error) {
      if (current !== revision) throw error

      restoreIdleAfterFailure(error)
    }

    let result: ValidationResult<Output>

    try {
      result = await resolveValidation(validator, values)
    } catch (validationError) {
      if (current !== revision) return { status: 'stale' }

      restoreIdleAfterFailure(validationError)
    }

    if (current !== revision) return { status: 'stale' }

    if (result.issues !== undefined) {
      state = Object.freeze({ status: 'invalid', ...groupIssues(values, result.issues) })
      notify()

      if (current !== revision) return { status: 'stale' }

      return { status: 'invalid', issues: result.issues }
    }

    state = emptyState<Values>('valid')
    notify()

    if (current !== revision) return { status: 'stale' }

    return { status: 'valid', value: result.value }
  }

  return { getState, invalidate, remapFieldErrors, validate }
}
