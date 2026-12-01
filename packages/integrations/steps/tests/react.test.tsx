import { createForm, defineForm } from '@former/engine'
import { useForm } from '@former/react-adapter'
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { StepNavigationOutcome } from '@/index'
import { useStepForm } from '@/react'

const wizardDefinition = defineForm({
  fields: { name: { initialValue: '' }, email: { initialValue: '' } },
  validation(values) {
    const issues = []
    if (!values.name) issues.push({ message: 'Enter your name', path: ['name'] })
    if (!values.email.includes('@')) {
      issues.push({ message: 'Enter a valid email', path: ['email'] })
    }
    return issues.length > 0 ? { issues } : { value: values }
  }
})

function Wizard() {
  const form = useForm(wizardDefinition)
  const steps = useStepForm(form, [
    { id: 'personal', fields: ['name'] },
    { id: 'account', fields: ['email'] }
  ])
  const field = steps.state.step.id === 'personal' ? 'name' : 'email'
  const fieldState = form.field(field).state
  const submitted = async () => {
    await steps.submit((values) => {
      form.setServerErrors({ formErrors: [`Welcome ${values.name}`] })
    })
  }

  return (
    <section>
      <h1>{steps.state.step.id}</h1>
      <label htmlFor={field}>{field}</label>
      <input
        id={field}
        aria-invalid={fieldState.showError || undefined}
        value={fieldState.value}
        onChange={(event) => form.setValue(field, event.target.value)}
      />
      {fieldState.showError && <p role='alert'>{fieldState.error}</p>}
      {!steps.state.isFirst && (
        <button type='button' onClick={steps.previous}>
          Back
        </button>
      )}
      {steps.state.isLast ? (
        <button type='button' onClick={submitted}>
          Finish
        </button>
      ) : (
        <button type='button' onClick={() => steps.next()}>
          Continue
        </button>
      )}
      {form.state.serverErrors.formErrors.map((error) => (
        <p key={error} role='status'>
          {error}
        </p>
      ))}
    </section>
  )
}

describe('useStepForm', () => {
  it('keeps its step state across renders and releases its subscription on unmount', async () => {
    const form = createForm(
      defineForm({ fields: { name: { initialValue: 'Ada' }, email: { initialValue: 'a@b.test' } } })
    )
    const { result, rerender, unmount } = renderHook(() =>
      useStepForm(form, [
        { id: 'name', fields: ['name'] },
        { id: 'email', fields: ['email'] }
      ])
    )
    const stepForm = result.current
    let notificationCount = 0
    const unsubscribe = stepForm.subscribe(() => {
      notificationCount++
    })

    let outcome: StepNavigationOutcome | undefined
    await act(async () => {
      outcome = await result.current.next()
    })
    expect(outcome).toEqual({ status: 'advanced', index: 1 })
    expect(notificationCount).toBe(1)
    rerender()
    expect(result.current.state.index).toBe(1)

    unmount()
    unsubscribe()
    expect(() => form.setValue('name', 'Grace')).not.toThrow()
  })

  it('walks a user through validation, navigation, and final submission', async () => {
    render(<Wizard />)
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect((await screen.findByRole('alert')).textContent).toContain('Enter your name')
    expect(screen.getByRole('heading', { name: 'personal' })).toBeDefined()

    fireEvent.change(screen.getByRole('textbox', { name: 'name' }), {
      target: { value: 'Ada' }
    })
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(await screen.findByRole('heading', { name: 'account' })).toBeDefined()

    fireEvent.click(screen.getByRole('button', { name: 'Finish' }))
    expect((await screen.findByRole('alert')).textContent).toContain('Enter a valid email')

    fireEvent.change(screen.getByRole('textbox', { name: 'email' }), {
      target: { value: 'ada@example.com' }
    })
    fireEvent.click(screen.getByRole('button', { name: 'Finish' }))
    expect((await screen.findByRole('status')).textContent).toContain('Welcome Ada')
  })
})
