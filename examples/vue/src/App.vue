<script setup lang="ts">
import { defineForm } from '@former/engine'
import { useForm } from '@former/vue-adapter'

const form = useForm(
  defineForm({
    fields: {
      name: { initialValue: '' }
    }
  })
)
const state = form.state

function updateName(event: Event) {
  form.setValue('name', (event.target as HTMLInputElement).value)
}
</script>

<template>
  <main>
    <label>
      Name
      <input :value="state.values.name" @input="updateName" />
    </label>
    <p>Hello, {{ state.values.name || 'stranger' }}!</p>
  </main>
</template>
