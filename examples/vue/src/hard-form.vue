<script setup lang="ts">
import { defineForm } from '@former/engine'
import { useForm } from '@former/vue-adapter'
import { ref } from 'vue'

const regions: Record<'US' | 'CA', readonly string[]> = {
  US: ['CA', 'NY'],
  CA: ['ON', 'QC']
} as const

const form = useForm(
  defineForm({
    fields: {
      plan: { initialValue: 'starter', control: 'select', allowedValues: ['starter', 'team'] },
      seats: { initialValue: 1, control: 'number' },
      business: { initialValue: false, control: 'checkbox' },
      company: { initialValue: '' },
      billingCountry: { initialValue: 'US', control: 'select', allowedValues: ['US', 'CA'] },
      billingRegion: { initialValue: '', control: 'select' },
      sameAddress: { initialValue: true, control: 'checkbox' },
      shippingCountry: { initialValue: 'US', control: 'select', allowedValues: ['US', 'CA'] },
      shippingRegion: { initialValue: '', control: 'select' }
    },
    validation(values) {
      const issues = []

      if (values.plan === 'team' && values.seats < 3) {
        issues.push({ message: 'Team plans need at least 3 seats', path: [{ key: 'seats' }] })
      }

      if (values.seats > 50) {
        issues.push({ message: 'Choose no more than 50 seats', path: [{ key: 'seats' }] })
      }

      if (values.business && !values.company.trim()) {
        issues.push({ message: 'Enter a company name', path: [{ key: 'company' }] })
      }

      if (!regions[values.billingCountry].includes(values.billingRegion)) {
        issues.push({ message: 'Choose a region for this country', path: [{ key: 'billingRegion' }] })
      }

      if (
        !values.sameAddress &&
        !regions[values.shippingCountry].includes(values.shippingRegion)
      ) {
        issues.push({
          message: 'Choose a shipping region for this country',
          path: [{ key: 'shippingRegion' }]
        })
      }

      return issues.length > 0 ? { issues } : { value: values }
    }
  })
)
const state = form.state
const message = ref('')

function changeBillingCountry(event: Event) {
  const country = (event.target as HTMLSelectElement).value as 'US' | 'CA'
  form.setValues({ billingCountry: country, billingRegion: '' })
}

function changeShippingCountry(event: Event) {
  const country = (event.target as HTMLSelectElement).value as 'US' | 'CA'
  form.setValues({ shippingCountry: country, shippingRegion: '' })
}

async function checkOrder() {
  const result = await form.submit(async (values) => {
    message.value = `${values.seats} ${values.plan} seats are ready`
  })
  if (result.status === 'invalid') message.value = ''
}
</script>

<template>
  <section>
    <h2>Hard</h2>
    <label>
      Plan
      <select
        :value="state.values.plan"
        @change="form.setValue('plan', ($event.target as HTMLSelectElement).value as 'starter' | 'team')"
      >
        <option value="starter">Starter</option>
        <option value="team">Team</option>
      </select>
    </label>
    <label>
      Seats
      <input
        type="number"
        min="1"
        :value="state.values.seats"
        @input="form.setValue('seats', Number(($event.target as HTMLInputElement).value))"
      />
    </label>
    <p>{{ state.validation.fieldErrors.seats?.[0] }}</p>
    <label>
      <input
        type="checkbox"
        :checked="state.values.business"
        @change="form.setValue('business', ($event.target as HTMLInputElement).checked)"
      />
      Business account
    </label>
    <label v-if="state.values.business">
      Company
      <input
        :value="state.values.company"
        @input="form.setValue('company', ($event.target as HTMLInputElement).value)"
      />
    </label>
    <label>
      Billing country
      <select :value="state.values.billingCountry" @change="changeBillingCountry">
        <option value="US">United States</option>
        <option value="CA">Canada</option>
      </select>
    </label>
    <label>
      Billing region
      <select
        :value="state.values.billingRegion"
        @change="form.setValue('billingRegion', ($event.target as HTMLSelectElement).value)"
      >
        <option value="">Choose a region</option>
        <option v-for="region in regions[state.values.billingCountry]" :key="region" :value="region">
          {{ region }}
        </option>
      </select>
    </label>
    <p>{{ state.validation.fieldErrors.billingRegion?.[0] }}</p>
    <label>
      <input
        type="checkbox"
        :checked="state.values.sameAddress"
        @change="form.setValue('sameAddress', ($event.target as HTMLInputElement).checked)"
      />
      Shipping address is the same
    </label>
    <template v-if="!state.values.sameAddress">
      <label>
        Shipping country
        <select :value="state.values.shippingCountry" @change="changeShippingCountry">
          <option value="US">United States</option>
          <option value="CA">Canada</option>
        </select>
      </label>
      <label>
        Shipping region
        <select
          :value="state.values.shippingRegion"
          @change="form.setValue('shippingRegion', ($event.target as HTMLSelectElement).value)"
        >
          <option value="">Choose a region</option>
          <option
            v-for="region in regions[state.values.shippingCountry]"
            :key="region"
            :value="region"
          >
            {{ region }}
          </option>
        </select>
      </label>
      <p>{{ state.validation.fieldErrors.shippingRegion?.[0] }}</p>
    </template>
    <button
      type="button"
      :disabled="state.submission.status === 'submitting'"
      @click="checkOrder"
    >
      {{ state.submission.status === 'submitting' ? 'Checking…' : 'Check order' }}
    </button>
    <p>{{ message }}</p>
    <p v-for="error in state.validation.formErrors" :key="error">{{ error }}</p>
  </section>
</template>
