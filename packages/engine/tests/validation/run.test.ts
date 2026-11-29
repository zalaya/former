import { describe, expect, it, vi } from 'vitest'
import { createForm, defineForm } from '@/index'

function deferred<Value>() {
  let resolve!: (value: Value) => void
  let reject!: (reason: unknown) => void
  const promise = new Promise<Value>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise
    reject = rejectPromise
  })

  return { promise, resolve, reject }
}

describe('validation runs', () => {
  it('returns transformed output without writing it into editable values', async () => {
    const form = createForm(
      defineForm({
        fields: { amount: { initialValue: '12.5' } },
        validation: (values) => ({ value: { amount: Number(values.amount) } })
      })
    )

    await expect(form.validate()).resolves.toEqual({
      status: 'valid',
      value: { amount: 12.5 }
    })
    expect(form.getValue('amount')).toBe('12.5')
  })

  it('lets only the latest concurrent run publish its result', async () => {
    const firstRun = deferred<{ value: string }>()
    const secondRun = deferred<{ value: string }>()
    let run = 0
    const form = createForm({
      fields: { value: { initialValue: 'first' } },
      validation: () => {
        run++
        if (run === 1) return firstRun.promise
        return secondRun.promise
      }
    })

    const first = form.validate()
    form.setValue('value', 'second')
    const second = form.validate()

    secondRun.resolve({ value: 'second result' })
    expect(await second).toEqual({ status: 'valid', value: 'second result' })

    firstRun.resolve({ value: 'first result' })
    expect(await first).toEqual({ status: 'stale' })
    expect(form.getState().validation.status).toBe('valid')
  })

  it('turns an obsolete provider rejection into stale without clearing newer state', async () => {
    const firstRun = deferred<{ value: string }>()
    const secondRun = deferred<{ value: string }>()
    let run = 0
    const form = createForm({
      fields: { value: { initialValue: 'first' } },
      validation: () => {
        run++
        if (run === 1) return firstRun.promise
        return secondRun.promise
      }
    })

    const first = form.validate()
    form.setValue('value', 'second')
    const second = form.validate()

    firstRun.reject(new Error('obsolete failure'))
    expect(await first).toEqual({ status: 'stale' })
    expect(form.getState().validation.status).toBe('validating')

    secondRun.resolve({ value: 'current result' })
    expect(await second).toEqual({ status: 'valid', value: 'current result' })
  })

  it('restores idle when the current provider rejects and permits a later retry', async () => {
    const providerError = new Error('provider failed')
    const validator = vi
      .fn()
      .mockRejectedValueOnce(providerError)
      .mockResolvedValueOnce({ value: { value: 'recovered' } })
    const form = createForm({
      fields: { value: { initialValue: 'input' } },
      validation: validator
    })

    await expect(form.validate()).rejects.toBe(providerError)
    expect(form.getState().validation.status).toBe('idle')
    await expect(form.validate()).resolves.toEqual({
      status: 'valid',
      value: { value: 'recovered' }
    })
  })

  it('restores idle and skips the provider when validating notification fails', async () => {
    const validator = vi.fn(() => ({ value: { value: 'validated' } }))
    const form = createForm({
      fields: { value: { initialValue: 'input' } },
      validation: validator
    })
    const delivered: string[] = []

    form.subscribe((snapshot) => {
      delivered.push(`first:${snapshot.validation.status}`)
      if (snapshot.validation.status === 'validating') throw new Error('cannot start')
    })
    form.subscribe((snapshot) => delivered.push(`second:${snapshot.validation.status}`))

    await expect(form.validate()).rejects.toThrow(AggregateError)

    expect(validator).not.toHaveBeenCalled()
    expect(form.getState().validation.status).toBe('idle')
    expect(delivered).toEqual([
      'first:validating',
      'second:validating',
      'first:idle',
      'second:idle'
    ])
  })

  it('keeps a committed result when subscribers fail during completion notification', async () => {
    const form = createForm({
      fields: { value: { initialValue: 'input' } },
      validation: (values) => ({ value: values })
    })
    const observer = vi.fn()

    form.subscribe((snapshot) => {
      if (snapshot.validation.status === 'valid') throw new Error('observer failed')
    })
    form.subscribe(observer)

    await expect(form.validate()).rejects.toThrow(AggregateError)

    expect(form.getState().validation.status).toBe('valid')
    expect(observer).toHaveBeenCalledTimes(2)
  })
})
