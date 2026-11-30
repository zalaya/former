import { defineForm } from '@former/engine'
import { Field, useForm } from '@former/react-adapter'
import { useState } from 'react'

const definition = defineForm({
  fields: {
    email: { initialValue: '', label: 'Email', description: 'Used for sign in' },
    password: { initialValue: '', label: 'Password' }
  },
  validateOnBlur: true,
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
      <Field form={form} name='email'>
        {({ field, inputProps, descriptionProps, error, errorProps }) => (
          <>
            <label htmlFor={inputProps.id}>Email</label>
            <input type='email' {...inputProps} />
            {descriptionProps && <p {...descriptionProps}>{field.definition.description}</p>}
            {error && <p {...errorProps}>{error}</p>}
          </>
        )}
      </Field>
      <Field form={form} name='password'>
        {({ inputProps, error, errorProps }) => (
          <>
            <label htmlFor={inputProps.id}>Password</label>
            <input type='password' {...inputProps} />
            {error && <p {...errorProps}>{error}</p>}
          </>
        )}
      </Field>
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
