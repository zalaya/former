export function createSubscriptions<Value>() {
  const listeners = new Set<(value: Value) => void>()
  const pending: Value[] = []
  let notifying = false

  function subscribe(listener: (value: Value) => void): () => void {
    listeners.add(listener)

    return () => {
      listeners.delete(listener)
    }
  }

  function notify(value: Value): void {
    pending.push(value)

    if (notifying) return

    notifying = true
    const errors: unknown[] = []

    try {
      for (let index = 0; index < pending.length; index++) {
        const snapshot = pending[index] as Value

        for (const listener of [...listeners]) {
          try {
            listener(snapshot)
          } catch (error) {
            errors.push(error)
          }
        }
      }
    } finally {
      pending.length = 0
      notifying = false
    }

    if (errors.length) {
      throw new AggregateError(errors, 'Form subscribers failed')
    }
  }

  return { subscribe, notify }
}
