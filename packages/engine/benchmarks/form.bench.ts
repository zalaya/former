import { createForm, defineForm } from '../src/index'

const warmupIterations = 2_000
const sampleIterations = 20_000
const sampleCount = 5

function measure(name: string, operation: () => void): void {
  for (let index = 0; index < warmupIterations; index++) operation()

  const samples: number[] = []
  for (let sample = 0; sample < sampleCount; sample++) {
    const start = performance.now()
    for (let index = 0; index < sampleIterations; index++) operation()
    samples.push((performance.now() - start) / sampleIterations)
  }

  samples.sort((left, right) => left - right)
  const medianMilliseconds = samples[Math.floor(samples.length / 2)] ?? 0
  const operationsPerSecond = Math.round(1_000 / medianMilliseconds)
  console.log(`${name}: ${operationsPerSecond.toLocaleString()} ops/s`)
}

const form = createForm(
  defineForm({
    fields: {
      name: { initialValue: '' },
      email: { initialValue: '' },
      age: { initialValue: 0 },
      active: { initialValue: false },
      address: {
        fields: {
          street: { initialValue: '' },
          city: { initialValue: '' }
        }
      },
      items: {
        array: {
          label: { initialValue: '' },
          quantity: { initialValue: 1 }
        }
      }
    }
  })
)
const items = form.array('items')
let nextValue = false

measure('getState', () => {
  form.getState()
})

measure('setValue', () => {
  nextValue = !nextValue
  form.setValue('active', nextValue)
})

measure('append and remove array item', () => {
  items.append()
  const item = items.items.at(-1)
  if (item) items.remove(item.id)
})

measure('create form', () => {
  createForm(
    defineForm({
      fields: {
        name: { initialValue: '' },
        email: { initialValue: '' },
        items: { array: { label: { initialValue: '' } } }
      }
    })
  )
})
