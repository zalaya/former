<script setup lang="ts">
import { ref } from 'vue'
import { defineForm } from '@former/engine'
import { Field, useForm } from '@former/vue-adapter'

const form = useForm(
  defineForm({
    fields: {
      email: { initialValue: '', label: 'Email', description: 'Used for sign in' },
      password: { initialValue: '', label: 'Password' },
      profile: { fields: { nickname: { initialValue: '', label: 'Nickname' } } },
      contacts: { array: { email: { initialValue: '' } } }
    },
    fieldVisibility: {
      password: (values) => values.email.includes('@')
    },
    validateOn: ['blur'],
    validation(values) {
      const issues = []

      if (!values.email.includes('@')) {
        issues.push({ message: 'Enter a valid email address', path: [{ key: 'email' }] })
      }

      if (values.email.includes('@') && values.password.length < 8) {
        issues.push({ message: 'Use at least 8 characters', path: [{ key: 'password' }] })
      }

      return issues.length > 0 ? { issues } : { value: values }
    }
  })
)
const state = form.state
const contacts = form.array('contacts')
const message = ref('')

async function loadExample() {
  await form.initialize(async () => ({
    email: 'ada@example.com',
    password: 'password123',
    profile: { nickname: '' },
    contacts: []
  }))
}

async function login() {
  const result = await form.submit(async (values) => {
    if (values.email.endsWith('@taken.test')) {
      form.setServerErrors({ fieldErrors: { email: ['This email is already registered'] } })
      return
    }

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
    <Field :form="form" name="profile.nickname" v-slot="{ inputProps, labelProps }">
      <label v-bind="labelProps">Nickname</label>
      <input v-bind="inputProps" />
    </Field>
    <h3>Additional contacts</h3>
    <div v-for="item in contacts.items" :key="item.id">
      <Field
        :form="form"
        :name="`contacts[${item.index}].email`"
        v-slot="{ inputProps, labelProps, error, errorProps }"
      >
        <label v-bind="labelProps">Contact email</label>
        <input type="email" v-bind="inputProps" />
        <p v-if="error" v-bind="errorProps">{{ error }}</p>
      </Field>
      <button type="button" @click="contacts.remove(item.id)">Remove contact</button>
    </div>
    <button type="button" @click="contacts.append()">Add contact</button>
    <Field :form="form" name="password" v-slot="{ state, inputProps, labelProps, error, errorProps }">
      <template v-if="state.visible">
        <label v-bind="labelProps">Password</label>
        <input type="password" v-bind="inputProps" />
        <p v-if="error" v-bind="errorProps">{{ error }}</p>
      </template>
    </Field>
    <p v-for="error in state.serverErrors.formErrors" :key="error" role="alert">{{ error }}</p>
    <button type="button" :disabled="state.submission.status === 'submitting'" @click="login">
      {{ state.submission.status === 'submitting' ? 'Signing in…' : 'Log in' }}
    </button>
    <button type="button" @click="loadExample">
      {{ state.initialization.status === 'loading' ? 'Loading…' : 'Load example values' }}
    </button>
    <p>{{ message }}</p>
  </section>
</template>
