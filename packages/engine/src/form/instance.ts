import type { FieldsDefinition, FormDefinition, FormValues } from '@/definition/definition'
import { prepareDefinition } from '@/definition/prepare'
import { createFormStore } from '@/form/store'
import { createSubscriptions } from '@/form/subscriptions'
import type {
  FormInstance,
  FormSnapshot,
  ServerErrorInput,
  ServerErrors,
  SubmissionOutcome,
  SubmissionState,
  SubmitHandler
} from '@/form/types'
import { createValidation } from '@/validation/run'
import type { ValidationOutcome } from '@/validation/types'

export function createForm<Fields extends FieldsDefinition, Output = FormValues<Fields>>(
  definition: FormDefinition<Fields, Output>
): FormInstance<Fields, Output> {
  const prepared = prepareDefinition(definition)
  const snapshot = prepared.definition
  const subscriptions = createSubscriptions<FormSnapshot<FormValues<Fields>>>()
  const state = createFormStore(snapshot.fields, prepared.initialValues, snapshot.fieldVisibility)
  let serverErrors: ServerErrors<FormValues<Fields>> = Object.freeze({
    fieldErrors: Object.freeze({}),
    formErrors: Object.freeze([])
  })
  let submissionState: SubmissionState = Object.freeze({ status: 'idle' })
  let submissionRevision = 0
  let cachedSnapshot: FormSnapshot<FormValues<Fields>> | undefined

  function getState(): FormSnapshot<FormValues<Fields>> {
    const formState = state.getState()
    const validationState = validation.getState()

    if (
      cachedSnapshot?.values === formState.values &&
      cachedSnapshot.fields === formState.fields &&
      cachedSnapshot.validation === validationState &&
      cachedSnapshot.serverErrors === serverErrors &&
      cachedSnapshot.submission === submissionState
    ) {
      return cachedSnapshot
    }

    cachedSnapshot = Object.freeze({
      ...formState,
      validation: validationState,
      serverErrors,
      submission: submissionState
    })
    return cachedSnapshot
  }

  const validation = createValidation(snapshot.validation, () => subscriptions.notify(getState()))

  function invalidateAndNotify(valuesChanged: boolean): void {
    const validationChanged = validation.invalidate()
    const submissionChanged = invalidateSubmission()
    if (valuesChanged || validationChanged || submissionChanged) {
      subscriptions.notify(getState())
    }
  }

  function invalidateSubmission(): boolean {
    submissionRevision++

    if (submissionState.status === 'idle') return false

    submissionState = Object.freeze({ status: 'idle' })
    return true
  }

  function notifyAfterSubmissionFailure(error: unknown): never {
    try {
      subscriptions.notify(getState())
    } catch (notificationError) {
      throw new AggregateError([error, notificationError], 'Submission and subscriber failures')
    }

    throw error
  }

  function restoreIdleAfterSubmissionFailure(error: unknown): never {
    submissionState = Object.freeze({ status: 'idle' })
    notifyAfterSubmissionFailure(error)
  }

  async function submit(handler: SubmitHandler<Output>): Promise<SubmissionOutcome> {
    const current = ++submissionRevision
    submissionState = Object.freeze({ status: 'submitting' })

    try {
      subscriptions.notify(getState())
    } catch (error) {
      if (current !== submissionRevision) throw error

      restoreIdleAfterSubmissionFailure(error)
    }

    if (current !== submissionRevision) return { status: 'stale' }

    let result: ValidationOutcome<Output>

    try {
      result = await validation.validate(state.getValues())
    } catch (error) {
      if (current !== submissionRevision) return { status: 'stale' }

      restoreIdleAfterSubmissionFailure(error)
    }

    if (current !== submissionRevision) return { status: 'stale' }

    if (result.status === 'stale') {
      submissionState = Object.freeze({ status: 'idle' })
      subscriptions.notify(getState())
      return { status: 'stale' }
    }

    if (result.status === 'invalid') {
      submissionState = Object.freeze({ status: 'idle' })
      state.touchAll()
      subscriptions.notify(getState())
      if (current !== submissionRevision) return { status: 'stale' }

      return { status: 'invalid', issues: result.issues }
    }

    try {
      await handler(result.value)
    } catch (error) {
      if (current !== submissionRevision) return { status: 'stale' }

      restoreIdleAfterSubmissionFailure(error)
    }

    if (current !== submissionRevision) return { status: 'stale' }

    submissionState = Object.freeze({ status: 'submitted' })
    subscriptions.notify(getState())
    if (current !== submissionRevision) return { status: 'stale' }

    return { status: 'submitted' }
  }

  function publishChange(changed: boolean): Promise<ValidationOutcome<Output> | undefined> {
    if (!changed) return Promise.resolve(undefined)

    removeServerErrors()
    invalidateAndNotify(true)

    if (!snapshot.validateOn?.includes('change')) return Promise.resolve(undefined)

    return validation.validate(state.getValues())
  }

  function setServerErrors(errors: ServerErrorInput<FormValues<Fields>>): void {
    const fieldErrors = Object.fromEntries(
      Object.entries(errors.fieldErrors ?? {}).map(([name, messages]) => {
        if (!Object.hasOwn(snapshot.fields, name)) {
          throw new Error(`Unknown field: ${name}`)
        }
        return [name, Object.freeze([...(messages ?? [])])]
      })
    ) as ServerErrors<FormValues<Fields>>['fieldErrors']
    serverErrors = Object.freeze({
      fieldErrors: Object.freeze(fieldErrors),
      formErrors: Object.freeze([...(errors.formErrors ?? [])])
    })
    subscriptions.notify(getState())
  }

  function removeServerErrors(name?: keyof Fields): boolean {
    const hadErrors =
      name === undefined
        ? Object.keys(serverErrors.fieldErrors).length > 0 || serverErrors.formErrors.length > 0
        : Object.hasOwn(serverErrors.fieldErrors, name)
    if (!hadErrors) return false

    if (name !== undefined) {
      const fieldErrors = { ...serverErrors.fieldErrors }
      delete fieldErrors[name]
      serverErrors = Object.freeze({
        fieldErrors: Object.freeze(fieldErrors),
        formErrors: serverErrors.formErrors
      })
    } else {
      serverErrors = Object.freeze({
        fieldErrors: Object.freeze({}),
        formErrors: Object.freeze([])
      })
    }

    return true
  }

  function clearServerErrors(name?: keyof Fields): void {
    if (removeServerErrors(name)) subscriptions.notify(getState())
  }

  async function blur<Name extends keyof Fields>(
    name: Name
  ): Promise<ValidationOutcome<Output> | undefined> {
    if (state.touch(name)) subscriptions.notify(getState())
    const validateOnBlur = snapshot.validateOn?.includes('blur') ?? snapshot.validateOnBlur
    if (!validateOnBlur) return undefined
    return validation.validate(state.getValues())
  }

  async function validateField<Name extends keyof Fields>(
    name: Name
  ): Promise<ValidationOutcome<Output>> {
    if (state.touch(name)) subscriptions.notify(getState())

    return validation.validate(state.getValues())
  }

  return {
    definition: snapshot,
    getValue: state.getValue,
    getValues: state.getValues,
    getState,
    validate: () => validation.validate(state.getValues()),
    validateField,
    setServerErrors,
    clearServerErrors,
    submit,
    setValue(name, value) {
      return publishChange(state.setValue(name, value))
    },
    setValues(values) {
      return publishChange(state.setValues(values))
    },
    field(name) {
      return {
        name: String(name),
        definition: snapshot.fields[name],
        get state() {
          const formState = getState()
          const errors = formState.validation.fieldErrors[name] ?? []
          const fieldState = formState.fields[name]
          return Object.freeze({
            ...fieldState,
            value: formState.values[name],
            errors: Object.freeze([...errors, ...(formState.serverErrors.fieldErrors[name] ?? [])]),
            serverErrors: formState.serverErrors.fieldErrors[name] ?? [],
            error: errors[0] ?? formState.serverErrors.fieldErrors[name]?.[0],
            serverError: formState.serverErrors.fieldErrors[name]?.[0],
            invalid:
              errors.length > 0 || (formState.serverErrors.fieldErrors[name]?.length ?? 0) > 0,
            showError:
              (fieldState.touched && errors.length > 0) ||
              (formState.serverErrors.fieldErrors[name]?.length ?? 0) > 0
          })
        },
        setValue(value) {
          return publishChange(state.setValue(name, value))
        },
        touch() {
          if (state.touch(name)) subscriptions.notify(getState())
        },
        blur() {
          return blur(name)
        }
      }
    },
    reset() {
      const hadServerErrors = removeServerErrors()
      invalidateAndNotify(state.reset() || hadServerErrors)
    },
    touch(name) {
      if (state.touch(name)) subscriptions.notify(getState())
    },
    blur,
    subscribe: subscriptions.subscribe
  }
}
