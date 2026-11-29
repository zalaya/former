<script setup lang="ts">
import { defineForm } from '@former/engine'
import { useForm } from '@former/vue-adapter'

const form = useForm(
  defineForm({
    fields: {
      firstName: { initialValue: '' },
      lastName: { initialValue: '' }
    }
  })
)
const state = form.state
</script>

<template>
  <section>
    <h2>Easy</h2>
    <label>
      First name
      <input
        :value="state.values.firstName"
        @input="form.setValue('firstName', ($event.target as HTMLInputElement).value)"
      />
    </label>
    <label>
      Last name
      <input
        :value="state.values.lastName"
        @input="form.setValue('lastName', ($event.target as HTMLInputElement).value)"
      />
    </label>
    <p>Hello, {{ state.values.firstName }} {{ state.values.lastName }}</p>
  </section>
</template>
