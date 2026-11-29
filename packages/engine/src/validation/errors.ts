import type { ValidationErrors, ValidationIssue, ValidationMessages } from '@/validation/types'

export function groupIssues<Values extends object>(
  values: Values,
  issues: readonly ValidationIssue[]
): ValidationMessages<Values> {
  const fields = new Map<keyof Values, string[]>()
  const formErrors: string[] = []

  for (const issue of issues) {
    const segment = issue.path?.[0]
    const key = typeof segment === 'object' && segment !== null ? segment.key : segment

    if (key === undefined || !Object.hasOwn(values, key)) {
      formErrors.push(issue.message)
      continue
    }

    const name = key as keyof Values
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
