import type { FormSnapshot } from '@/form/types'
import type { FormState } from '@/state/types'
import type { ValidationState } from '@/validation/types'

export function createSnapshotReader<Values>(
  readValues: () => FormState<Values>,
  readValidation: () => ValidationState<Values>
): () => FormSnapshot<Values> {
  let cached: FormSnapshot<Values> | undefined

  return function getSnapshot() {
    const values = readValues()
    const validation = readValidation()

    if (cached?.values === values.values && cached.validation === validation) return cached

    cached = Object.freeze({ ...values, validation })
    return cached
  }
}
