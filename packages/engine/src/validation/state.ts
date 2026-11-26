import type { ValidationState } from '@/validation/types'

export function emptyState<Values>(): ValidationState<Values> {
  return Object.freeze({
    status: 'idle',
    fieldErrors: Object.freeze({}),
    formErrors: Object.freeze([])
  })
}
