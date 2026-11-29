import { defineForm } from '@former/engine'
import { useForm } from '@former/react-adapter'

const definition = defineForm({
  fields: {
    firstName: { initialValue: '' },
    lastName: { initialValue: '' }
  }
})

export function EasyForm() {
  const form = useForm(definition)

  return (
    <section>
      <h2>Easy</h2>
      <label>
        First name
        <input
          value={form.state.values.firstName}
          onChange={(event) => form.setValue('firstName', event.currentTarget.value)}
        />
      </label>
      <label>
        Last name
        <input
          value={form.state.values.lastName}
          onChange={(event) => form.setValue('lastName', event.currentTarget.value)}
        />
      </label>
      <p>
        Hello, {form.state.values.firstName} {form.state.values.lastName}
      </p>
    </section>
  )
}
