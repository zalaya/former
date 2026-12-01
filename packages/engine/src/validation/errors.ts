import type { ValidationErrors, ValidationIssue, ValidationMessages } from '@/validation/types'

function hasPath(values: object, path: string): boolean {
  let current: unknown = values

  for (const segment of path.matchAll(/([^[.\]]+)|\[(\d+)\]/g)) {
    const key = segment[2] === undefined ? segment[1] : Number(segment[2])
    if (key === undefined) return false
    if (typeof current !== 'object' || current === null || !Object.hasOwn(current, key)) {
      return false
    }

    current = Reflect.get(current, key)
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
    const segments = issue.path?.map((segment) => {
      if (typeof segment === 'object' && segment !== null) return String(segment.key)
      return String(segment)
    })
    const key = segments?.reduce((path, segment) => {
      if (/^\d+$/.test(segment)) return `${path}[${segment}]`
      return path ? `${path}.${segment}` : segment
    }, '')

    if (key === undefined || !hasPath(values, key)) {
      formErrors.push(issue.message)
      continue
    }

    let fieldValue: unknown = values
    for (const [, property, index] of key.matchAll(/([^[.\]]+)|\[(\d+)\]/g)) {
      if (typeof fieldValue !== 'object' || fieldValue === null) break
      const segment = index === undefined ? property : Number(index)
      if (segment === undefined) break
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
