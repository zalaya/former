import type {
  FieldsDefinition,
  FormDefinition,
  FormInstance,
  FormSnapshot,
  FormValues
} from '@former/engine'
import { createForm } from '@former/engine'
import type { ShallowRef } from 'vue'
import { getCurrentScope, onScopeDispose, shallowReadonly, shallowRef } from 'vue'

export type VueFormInstance<
  Fields extends FieldsDefinition,
  Output = FormValues<Fields>
> = FormInstance<Fields, Output> & {
  readonly state: Readonly<ShallowRef<FormSnapshot<FormValues<Fields>>>>
}

export function useForm<Fields extends FieldsDefinition, Output = FormValues<Fields>>(
  definition: FormDefinition<Fields, Output>
): VueFormInstance<Fields, Output> {
  if (!getCurrentScope()) {
    throw new Error('useForm must be called inside an active Vue effect scope')
  }

  const form = createForm(definition)
  const state = shallowRef(form.getState())
  const unsubscribe = form.subscribe((snapshot) => {
    state.value = snapshot
  })

  onScopeDispose(unsubscribe)

  return { ...form, state: shallowReadonly(state) }
}
