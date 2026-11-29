import type {
  FieldsDefinition,
  FormDefinition,
  FormInstance,
  FormSnapshot,
  FormValues
} from '@former/engine'
import { createForm } from '@former/engine'
import { useMemo, useState, useSyncExternalStore } from 'react'

export type ReactFormInstance<
  Fields extends FieldsDefinition,
  Output = FormValues<Fields>
> = FormInstance<Fields, Output> & {
  readonly state: FormSnapshot<FormValues<Fields>>
}

export function useForm<Fields extends FieldsDefinition, Output = FormValues<Fields>>(
  definition: FormDefinition<Fields, Output>
): ReactFormInstance<Fields, Output> {
  const [form] = useState(() => createForm(definition))
  const state = useSyncExternalStore(form.subscribe, form.getState, form.getState)

  return useMemo(() => ({ ...form, state }), [form, state])
}
