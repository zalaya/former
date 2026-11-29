<script setup lang="ts">
import { ref } from 'vue'
import { defineForm } from '@former/engine'
import { useForm } from '@former/vue-adapter'

const form = useForm(
  defineForm({
    fields: {
      email: { initialValue: '' },
      password: { initialValue: '' }
    },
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
    <label>
      Email
      <input
        type="email"
        :value="state.values.email"
        @input="form.setValue('email', ($event.target as HTMLInputElement).value)"
      />
    </label>
    <p>{{ state.validation.fieldErrors.email?.[0] }}</p>
    <label>
      Password
      <input
        type="password"
        :value="state.values.password"
        @input="form.setValue('password', ($event.target as HTMLInputElement).value)"
      />
    </label>
    <p>{{ state.validation.fieldErrors.password?.[0] }}</p>
    <button type="button" :disabled="state.submission.status === 'submitting'" @click="login">
      {{ state.submission.status === 'submitting' ? 'Signing in…' : 'Log in' }}
    </button>
    <p>{{ message }}</p>
  </section>
</template>
