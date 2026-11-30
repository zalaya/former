import { describe, expect, it, vi } from 'vitest'
import { createForm, defineForm } from '@/index'

function deferred<Value>() {
  let resolve!: (value: Value) => void
  const promise = new Promise<Value>((resolvePromise) => {
    resolve = resolvePromise
  })

  return { promise, resolve }
}

describe('form submission', () => {
  it('validates before submitting transformed values and exposes progress', async () => {
    const form = createForm(
      defineForm({
        fields: { amount: { initialValue: '12' } },
        validation: (values) => ({ value: { amount: Number(values.amount) } })
      })
    )
    const handler = vi.fn()
    const statuses: string[] = []

    form.subscribe((snapshot) => {
      statuses.push(`${snapshot.submission.status}:${snapshot.validation.status}`)
    })

    await expect(form.submit(handler)).resolves.toEqual({ status: 'submitted' })

    expect(handler).toHaveBeenCalledWith({ amount: 12 })
    expect(form.getState().submission.status).toBe('submitted')
    expect(statuses).toEqual([
      'submitting:idle',
      'submitting:validating',
      'submitting:valid',
      'submitted:valid'
    ])
  })

  it('does not call the handler when validation fails', async () => {
    const form = createForm({
      fields: { email: { initialValue: '' } },
      validation: () => ({
        issues: [{ message: 'Required', path: [{ key: 'email' }] }]
      })
    })
    const handler = vi.fn()

    await expect(form.submit(handler)).resolves.toMatchObject({ status: 'invalid' })

    expect(handler).not.toHaveBeenCalled()
    expect(form.getState().validation.status).toBe('invalid')
    expect(form.getState().submission.status).toBe('idle')
    expect(form.getState().fields.email.touched).toBe(true)
  })

  it('returns stale when values change during submission', async () => {
    const request = deferred<void>()
    const form = createForm({ fields: { value: { initialValue: 'before' } } })
    const submission = form.submit(() => request.promise)

    expect(form.getState().submission.status).toBe('submitting')

    form.setValue('value', 'after')
    request.resolve()

    await expect(submission).resolves.toEqual({ status: 'stale' })
    expect(form.getState().submission.status).toBe('idle')
  })

  it('lets only the latest concurrent submission commit', async () => {
    const firstRequest = deferred<void>()
    const secondRequest = deferred<void>()
    const form = createForm({ fields: { value: { initialValue: 'ready' } } })
    const first = form.submit(() => firstRequest.promise)
    const second = form.submit(() => secondRequest.promise)

    firstRequest.resolve()
    await expect(first).resolves.toEqual({ status: 'stale' })
    expect(form.getState().submission.status).toBe('submitting')

    secondRequest.resolve()
    await expect(second).resolves.toEqual({ status: 'submitted' })
    expect(form.getState().submission.status).toBe('submitted')
  })

  it('restores idle and rejects when the handler fails', async () => {
    const error = new Error('request failed')
    const form = createForm({ fields: { value: { initialValue: 'ready' } } })

    await expect(form.submit(() => Promise.reject(error))).rejects.toBe(error)

    expect(form.getState().submission.status).toBe('idle')
    expect(form.getState().validation.status).toBe('valid')
  })

  it('does not start validation when submission notification fails', async () => {
    const form = createForm({ fields: { value: { initialValue: 'ready' } } })
    const handler = vi.fn()
    form.subscribe((snapshot) => {
      if (snapshot.submission.status === 'submitting') throw new Error('cannot start')
    })

    await expect(form.submit(handler)).rejects.toThrow(AggregateError)

    expect(handler).not.toHaveBeenCalled()
    expect(form.getState().submission.status).toBe('idle')
    expect(form.getState().validation.status).toBe('idle')
  })
})
