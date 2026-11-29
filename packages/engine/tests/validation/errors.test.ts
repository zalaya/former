import { describe, expect, it } from 'vitest'
import { createForm } from '@/index'

describe('validation issue mapping', () => {
  it('groups repeated field issues and preserves missing or unknown paths as form errors', async () => {
    const form = createForm({
      fields: {
        email: { initialValue: '' },
        age: { initialValue: 0, control: 'number' }
      },
      validation: () => ({
        issues: [
          { message: 'Required', path: [{ key: 'email' }] },
          { message: 'Invalid format', path: [{ key: 'email' }] },
          { message: 'Unknown field', path: [{ key: 'missing' }] },
          { message: 'General error' }
        ]
      })
    })

    const result = await form.validate()

    expect(result.status).toBe('invalid')
    if (result.status !== 'invalid') throw new Error('Expected invalid validation result')
    expect(result.issues).toHaveLength(4)
    expect(form.getState().validation).toEqual({
      status: 'invalid',
      fieldErrors: { email: ['Required', 'Invalid format'] },
      formErrors: ['Unknown field', 'General error']
    })
  })
})
