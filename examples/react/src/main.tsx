import { defineForm } from '@former/engine'
import { useForm } from '@former/react-adapter'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

const definition = defineForm({
  fields: {
    name: { initialValue: '' }
  }
})

function App() {
  const form = useForm(definition)

  return (
    <main>
      <label>
        Name
        <input
          value={form.state.values.name}
          onChange={(event) => form.setValue('name', event.currentTarget.value)}
        />
      </label>
      <p>Hello, {form.state.values.name || 'stranger'}!</p>
    </main>
  )
}

const root = document.getElementById('root')

if (!root) {
  throw new Error('Root element was not found')
}

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>
)
