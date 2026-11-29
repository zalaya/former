import { defineForm } from '@former/engine'
import { useForm } from '@former/react-adapter'
import { useState } from 'react'

const definition = defineForm({
  fields: {
    email: { initialValue: '' },
    password: { initialValue: '' }
  },
  validation(values) {
    const issues = []

    if (!values.email.includes('@')) {
      issues.push({ message: 'Enter a valid email address', path: [{ key: 'email' }] })
    }

    if (values.password.length < 8) {
      issues.push({ message: 'Use at least 8 characters', path: [{ key: 'password' }] })
    }

    return issues.length > 0 ? { issues } : { value: values }
  }
})

export function MediumForm() {
  const form = useForm(definition)
  const [message, setMessage] = useState('')

  async function login() {
    const result = await form.submit(async (values) => {
      setMessage(`Ready to log in as ${values.email}`)
    })
    if (result.status === 'invalid') setMessage('')
  }

  return (
    <section>
      <h2>Medium</h2>
      <label>
        Email
        <input
          type='email'
          value={form.state.values.email}
          onChange={(event) => form.setValue('email', event.currentTarget.value)}
        />
      </label>
      <p>{form.state.validation.fieldErrors.email?.[0]}</p>
      <label>
        Password
        <input
          type='password'
          value={form.state.values.password}
          onChange={(event) => form.setValue('password', event.currentTarget.value)}
        />
      </label>
      <p>{form.state.validation.fieldErrors.password?.[0]}</p>
      <button
        type='button'
        onClick={login}
        disabled={form.state.submission.status === 'submitting'}
      >
        {form.state.submission.status === 'submitting' ? 'Signing in…' : 'Log in'}
      </button>
      <p>{message}</p>
    </section>
  )
}
