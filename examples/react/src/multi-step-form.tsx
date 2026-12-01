import { defineForm } from '@former/engine'
import { useForm } from '@former/react-adapter'
import { useStepForm } from '@former/steps/react'
import type { FormEvent } from 'react'
import { useState } from 'react'

const definition = defineForm({
  fields: {
    name: { initialValue: '', label: 'Name' },
    email: { initialValue: '', label: 'Email' }
  },
  validation(values) {
    const issues = []
    if (!values.name.trim()) issues.push({ message: 'Enter your name', path: ['name'] })
    if (!values.email.includes('@')) {
      issues.push({ message: 'Enter a valid email address', path: ['email'] })
    }
    return issues.length > 0 ? { issues } : { value: values }
  }
})

export function MultiStepForm() {
  const form = useForm(definition)
  const steps = useStepForm(form, [
    { id: 'personal', fields: ['name'] },
    { id: 'account', fields: ['email'] }
  ])
  const [message, setMessage] = useState('')
  const fieldName = steps.state.step.id === 'personal' ? 'name' : 'email'
  const field = form.field(fieldName)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!steps.state.isLast) {
      await steps.next()
      return
    }

    const result = await steps.submit((values) => {
      setMessage(`Ready for ${values.name} at ${values.email}`)
    })
    if (result.status === 'invalid') setMessage('')
  }

  return (
    <section>
      <h3>Multi-step account setup</h3>
      <form onSubmit={submit}>
        <p>
          Step {steps.state.index + 1} of 2: {steps.state.step.id}
        </p>
        <label htmlFor={fieldName}>{field.definition.label}</label>
        <input
          id={fieldName}
          name={fieldName}
          type={fieldName === 'email' ? 'email' : 'text'}
          value={field.state.value}
          aria-invalid={field.state.showError || undefined}
          aria-describedby={field.state.showError ? `${fieldName}-error` : undefined}
          onChange={(event) => field.setValue(event.currentTarget.value)}
          onBlur={() => field.blur()}
        />
        {field.state.showError && (
          <p id={`${fieldName}-error`} role='alert'>
            {field.state.error}
          </p>
        )}
        {steps.state.isFirst ? (
          <button type='submit'>Continue</button>
        ) : (
          <>
            <button type='button' onClick={steps.previous}>
              Back
            </button>
            <button type='submit'>Finish</button>
          </>
        )}
      </form>
      <p role='status'>{message}</p>
    </section>
  )
}
