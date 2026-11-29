import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { EasyForm } from '@/easy-form'
import { HardForm } from '@/hard-form'
import { MediumForm } from '@/medium-form'

function App() {
  return (
    <main>
      <EasyForm />
      <MediumForm />
      <HardForm />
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
