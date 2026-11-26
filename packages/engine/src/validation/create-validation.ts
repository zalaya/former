import { groupIssues } from '@/validation/errors'
import { resolveValidation } from '@/validation/resolve'
import { emptyState } from '@/validation/state'
import type {
  ValidationOutcome,
  ValidationResult,
  ValidationState,
  Validator
} from '@/validation/types'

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

  async function validate(values: Values): Promise<ValidationOutcome<Output>> {
    const current = ++revision
    state = Object.freeze({ ...state, status: 'validating' })

    let result: ValidationResult<Output>

    try {
      notify()
      result = await resolveValidation(validator, values)
    } catch (error) {
      if (current !== revision) return { status: 'stale' }

      state = emptyState<Values>()
      notify()
      throw error
    }

    if (current !== revision) return { status: 'stale' }

    if (result.issues) {
      state = Object.freeze({ status: 'invalid', ...groupIssues(values, result.issues) })
      notify()

      if (current !== revision) return { status: 'stale' }

      return { status: 'invalid', issues: result.issues }
    }

    state = Object.freeze({ ...emptyState<Values>(), status: 'valid' })
    notify()

    if (current !== revision) return { status: 'stale' }

    return { status: 'valid', value: result.value }
  }

  return { getState, invalidate, validate }
}
