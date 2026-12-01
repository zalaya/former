import { defineForm } from '@former/engine'
import { Field, useForm } from '@former/react-adapter'
import type { FormEvent } from 'react'
import { useState } from 'react'

const definition = defineForm({
  fields: {
    email: { initialValue: '', label: 'Email', description: 'Used for sign in' },
    password: { initialValue: '', label: 'Password' },
    profile: { fields: { nickname: { initialValue: '', label: 'Nickname' } } },
    contacts: { array: { email: { initialValue: '' } } }
  },
  fieldVisibility: {
    password: (values) => values.email.includes('@')
  },
  validateOn: ['blur'],
  validation(values) {
    const issues = []

    if (!values.email.includes('@')) {
      issues.push({ message: 'Enter a valid email address', path: [{ key: 'email' }] })
    }

    if (values.email.includes('@') && values.password.length < 8) {
      issues.push({ message: 'Use at least 8 characters', path: [{ key: 'password' }] })
    }

    values.contacts.forEach((contact, index) => {
      if (!contact.email.includes('@')) {
        issues.push({
          message: 'Enter a valid contact email address',
          path: ['contacts', index, 'email']
        })
      }
    })

    return issues.length > 0 ? { issues } : { value: values }
  }
})

export function MediumForm() {
  const form = useForm(definition)
  const contacts = form.array('contacts')
  const [message, setMessage] = useState('')

  async function loadExample() {
    await form.initialize(async () => ({
      email: 'ada@example.com',
      password: 'password123',
      profile: { nickname: '' },
      contacts: []
    }))
  }

  async function login() {
    const result = await form.submit(async (values) => {
      if (values.email.endsWith('@taken.test')) {
        form.setServerErrors({ fieldErrors: { email: ['This email is already registered'] } })
        return
      }

      setMessage(`Ready to log in as ${values.email}`)
    })
    if (result.status === 'invalid') setMessage('')
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    await login()
  }

  return (
    <section>
      <h2>Medium</h2>
      <form noValidate onSubmit={submit}>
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
        <Field form={form} name='profile.nickname'>
          {({ inputProps }) => (
            <>
              <label htmlFor={inputProps.id}>Nickname</label>
              <input {...inputProps} />
            </>
          )}
        </Field>
        <h3>Additional contacts</h3>
        {contacts.items.map(({ id, index }) => (
          <div key={id}>
            <Field form={form} name={`contacts[${index}].email`}>
              {({ inputProps, error, errorProps }) => (
                <>
                  <label htmlFor={inputProps.id}>Contact email</label>
                  <input type='email' {...inputProps} />
                  {error && <p {...errorProps}>{error}</p>}
                </>
              )}
            </Field>
            <button
              type='button'
              disabled={index === 0}
              onClick={() => contacts.move(id, index - 1)}
            >
              Move up
            </button>
            <button type='button' onClick={() => contacts.remove(id)}>
              Remove contact
            </button>
          </div>
        ))}
        <button type='button' onClick={() => contacts.append()}>
          Add contact
        </button>
        <Field form={form} name='password'>
          {({ field, inputProps, error, errorProps }) =>
            field.state.visible && (
              <>
                <label htmlFor={inputProps.id}>Password</label>
                <input type='password' {...inputProps} />
                {error && <p {...errorProps}>{error}</p>}
              </>
            )
          }
        </Field>
        {form.state.serverErrors.formErrors.map((error) => (
          <p key={error} role='alert'>
            {error}
          </p>
        ))}
        <button type='submit' disabled={form.state.submission.status === 'submitting'}>
          {form.state.submission.status === 'submitting' ? 'Signing in…' : 'Log in'}
        </button>
        <button type='button' onClick={loadExample}>
          {form.state.initialization.status === 'loading' ? 'Loading…' : 'Load example values'}
        </button>
        <p>{message}</p>
      </form>
    </section>
  )
}
