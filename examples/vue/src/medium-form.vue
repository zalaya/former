<script setup lang="ts">
import { ref } from 'vue'
import { defineForm } from '@former/engine'
import { Field, useForm } from '@former/vue-adapter'

const form = useForm(
  defineForm({
    fields: {
      email: { initialValue: '', label: 'Email', description: 'Used for sign in' },
      password: { initialValue: '', label: 'Password' }
    },
    validateOn: ['blur'],
    validation(values) {
      const issues = []

      if (!values.email.includes('@')) {
        issues.push({ message: 'Enter a valid email address', path: [{ key: 'email' }] })
      }

      if (values.password.length < 8) {
        issues.push({ message: 'Use at least 8 characters', path: [{ key: 'password' }] })
      }

      return issues.length > 0 ? { issues } : { value: values }
    }
  })
)
const state = form.state
const message = ref('')

async function login() {
  const result = await form.submit(async (values) => {
    message.value = `Ready to log in as ${values.email}`
  })
  if (result.status === 'invalid') message.value = ''
}
</script>

<template>
  <section>
    <h2>Medium</h2>
    <Field :form="form" name="email" v-slot="{ field, state, inputProps, labelProps, descriptionProps, error, errorProps }">
      <label v-bind="labelProps">Email</label>
      <input type="email" v-bind="inputProps" />
      <p v-if="descriptionProps" v-bind="descriptionProps">{{ field.definition.description }}</p>
      <p v-if="error" v-bind="errorProps">{{ error }}</p>
    </Field>
    <Field :form="form" name="password" v-slot="{ state, inputProps, labelProps, error, errorProps }">
      <label v-bind="labelProps">Password</label>
      <input type="password" v-bind="inputProps" />
      <p v-if="error" v-bind="errorProps">{{ error }}</p>
    </Field>
    <button type="button" :disabled="state.submission.status === 'submitting'" @click="login">
      {{ state.submission.status === 'submitting' ? 'Signing in…' : 'Log in' }}
    </button>
    <p>{{ message }}</p>
  </section>
</template>
