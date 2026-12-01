import type {
  FieldPath,
  FieldsDefinition,
  FormInstance,
  FormValues,
  SubmissionOutcome
} from '@former/engine'

export interface FormStep<Values> {
  readonly id: string
  readonly fields: readonly FieldPath<Values>[]
}

export interface StepFormState<Values> {
  readonly index: number
  readonly step: FormStep<Values>
  readonly isFirst: boolean
  readonly isLast: boolean
}

export type StepNavigationOutcome =
  | { readonly status: 'advanced'; readonly index: number }
  | { readonly status: 'invalid'; readonly index: number }
  | { readonly status: 'last'; readonly index: number }
  | { readonly status: 'stale' }

export interface StepForm<Values, Output> {
  readonly state: StepFormState<Values>
  next(): Promise<StepNavigationOutcome>
  previous(): void
  submit(handler: (value: Output) => void | Promise<void>): Promise<SubmissionOutcome>
  reset(): void
  subscribe(listener: (state: StepFormState<Values>) => void): () => void
}

export function createStepForm<Fields extends FieldsDefinition, Output>(
  form: FormInstance<Fields, Output>,
  steps: readonly FormStep<FormValues<Fields>>[]
): StepForm<FormValues<Fields>, Output> {
  if (steps.length === 0) throw new TypeError('A stepped form must have at least one step')
  if (new Set(steps.map((step) => step.id)).size !== steps.length) {
    throw new TypeError('Step IDs must be unique')
  }

  for (const step of steps) {
    if (step.id.length === 0) throw new TypeError('Step IDs must not be empty')
    for (const field of step.fields) {
      if (!form.field(field).definition) {
        throw new TypeError(`Unknown field in step "${step.id}": ${field}`)
      }
    }
  }

  const preparedSteps = Object.freeze(
    steps.map((step) =>
      Object.freeze({
        id: step.id,
        fields: Object.freeze([...step.fields])
      })
    )
  )
  let index = 0
  let revision = 0
  let cachedState: StepFormState<FormValues<Fields>> | undefined
  const listeners = new Set<(state: StepFormState<FormValues<Fields>>) => void>()

  function getState(): StepFormState<FormValues<Fields>> {
    if (cachedState?.index === index) return cachedState
    const step = preparedSteps[index]
    if (!step) throw new Error(`Unknown step index: ${index}`)

    const state = Object.freeze({
      index,
      step,
      isFirst: index === 0,
      isLast: index === preparedSteps.length - 1
    })
    cachedState = state
    return state
  }

  function notify(): void {
    const state = getState()
    const errors: unknown[] = []

    for (const listener of [...listeners]) {
      try {
        listener(state)
      } catch (error) {
        errors.push(error)
      }
    }

    if (errors.length > 0) {
      throw new AggregateError(errors, 'Step form subscribers failed')
    }
  }

  async function next(): Promise<StepNavigationOutcome> {
    const currentRevision = ++revision
    const currentStep = getState()
    if (currentStep.isLast) return { status: 'last', index }

    const result = await form.validate()
    if (currentRevision !== revision || result.status === 'stale') return { status: 'stale' }

    const snapshot = form.getState()
    const hasStepErrors = currentStep.step.fields.some(
      (field) =>
        (snapshot.validation.fieldErrors[field]?.length ?? 0) > 0 ||
        (snapshot.serverErrors.fieldErrors[field]?.length ?? 0) > 0
    )
    const hasFormErrors =
      snapshot.validation.formErrors.length > 0 || snapshot.serverErrors.formErrors.length > 0

    if (hasStepErrors || hasFormErrors) {
      for (const field of currentStep.step.fields) form.touch(field)
      return { status: 'invalid', index }
    }

    index++
    cachedState = undefined
    notify()
    return { status: 'advanced', index }
  }

  function previous(): void {
    revision++
    if (index === 0) return

    index--
    cachedState = undefined
    notify()
  }

  function reset(): void {
    revision++
    index = 0
    cachedState = undefined
    const errors: unknown[] = []

    try {
      form.reset()
    } catch (error) {
      errors.push(error)
    }

    try {
      notify()
    } catch (error) {
      errors.push(error)
    }

    if (errors.length > 0) {
      throw new AggregateError(errors, 'Step form reset failed')
    }
  }

  return {
    get state() {
      return getState()
    },
    next,
    previous,
    submit: (handler) => form.submit(handler),
    reset,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    }
  }
}
