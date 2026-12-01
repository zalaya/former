import type { ValidationErrors, ValidationIssue, ValidationMessages } from '@/validation/types'

function hasPath(values: object, path: string): boolean {
  let current: unknown = values

  for (const segment of path.split('.')) {
    if (typeof current !== 'object' || current === null || !Object.hasOwn(current, segment)) {
      return false
    }

    current = Reflect.get(current, segment)
  }

  return true
}

export function groupIssues<Values extends object>(
  values: Values,
  issues: readonly ValidationIssue[]
): ValidationMessages<Values> {
  const fields = new Map<string, string[]>()
  const formErrors: string[] = []

  for (const issue of issues) {
    const path = issue.path?.map((segment) => {
      if (typeof segment === 'object' && segment !== null) return String(segment.key)
      return String(segment)
    })
    const key = path?.join('.')

    if (key === undefined || !hasPath(values, key)) {
      formErrors.push(issue.message)
      continue
    }

    let fieldValue: unknown = values
    for (const segment of key.split('.')) {
      if (typeof fieldValue !== 'object' || fieldValue === null) break
      fieldValue = Reflect.get(fieldValue, segment)
    }

    if (typeof fieldValue === 'object' && fieldValue !== null) {
      formErrors.push(issue.message)
      continue
    }

    const name = key as keyof ValidationErrors<Values>
    const messages = fields.get(name) ?? []
    messages.push(issue.message)
    fields.set(name, messages)
  }

  const fieldErrors = Object.fromEntries(
    [...fields].map(([name, messages]) => [name, Object.freeze(messages)])
  ) as ValidationErrors<Values>

  return {
    fieldErrors: Object.freeze(fieldErrors),
    formErrors: Object.freeze(formErrors)
  }
}
