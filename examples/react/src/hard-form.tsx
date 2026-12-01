import { defineForm } from '@former/engine'
import { useForm } from '@former/react-adapter'
import { useState } from 'react'
import { MultiStepForm } from '@/multi-step-form'

const regions: Record<'US' | 'CA', readonly string[]> = {
  US: ['CA', 'NY'],
  CA: ['ON', 'QC']
} as const

const definition = defineForm({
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

    if (!values.sameAddress && !regions[values.shippingCountry].includes(values.shippingRegion)) {
      issues.push({
        message: 'Choose a shipping region for this country',
        path: [{ key: 'shippingRegion' }]
      })
    }

    return issues.length > 0 ? { issues } : { value: values }
  }
})

export function HardForm() {
  const form = useForm(definition)
  const state = form.state
  const [message, setMessage] = useState('')

  function changeBillingCountry(country: 'US' | 'CA') {
    form.setValues({ billingCountry: country, billingRegion: '' })
  }

  function changeShippingCountry(country: 'US' | 'CA') {
    form.setValues({ shippingCountry: country, shippingRegion: '' })
  }

  async function checkOrder() {
    const result = await form.submit(async (values) => {
      setMessage(`${values.seats} ${values.plan} seats are ready`)
    })
    if (result.status === 'invalid') setMessage('')
  }

  return (
    <section>
      <h2>Hard</h2>
      <label>
        Plan
        <select
          value={state.values.plan}
          onChange={(event) =>
            form.setValue('plan', event.currentTarget.value as 'starter' | 'team')
          }
        >
          <option value='starter'>Starter</option>
          <option value='team'>Team</option>
        </select>
      </label>
      <label>
        Seats
        <input
          type='number'
          min='1'
          value={state.values.seats}
          onChange={(event) => form.setValue('seats', Number(event.currentTarget.value))}
        />
      </label>
      <p>{state.validation.fieldErrors.seats?.[0]}</p>
      <label>
        <input
          type='checkbox'
          checked={state.values.business}
          onChange={(event) => form.setValue('business', event.currentTarget.checked)}
        />
        Business account
      </label>
      {state.values.business && (
        <label>
          Company
          <input
            value={state.values.company}
            onChange={(event) => form.setValue('company', event.currentTarget.value)}
          />
        </label>
      )}
      <label>
        Billing country
        <select
          value={state.values.billingCountry}
          onChange={(event) => changeBillingCountry(event.currentTarget.value as 'US' | 'CA')}
        >
          <option value='US'>United States</option>
          <option value='CA'>Canada</option>
        </select>
      </label>
      <label>
        Billing region
        <select
          value={state.values.billingRegion}
          onChange={(event) => form.setValue('billingRegion', event.currentTarget.value)}
        >
          <option value=''>Choose a region</option>
          {regions[state.values.billingCountry].map((region) => (
            <option key={region} value={region}>
              {region}
            </option>
          ))}
        </select>
      </label>
      <p>{state.validation.fieldErrors.billingRegion?.[0]}</p>
      <label>
        <input
          type='checkbox'
          checked={state.values.sameAddress}
          onChange={(event) => form.setValue('sameAddress', event.currentTarget.checked)}
        />
        Shipping address is the same
      </label>
      {!state.values.sameAddress && (
        <>
          <label>
            Shipping country
            <select
              value={state.values.shippingCountry}
              onChange={(event) => changeShippingCountry(event.currentTarget.value as 'US' | 'CA')}
            >
              <option value='US'>United States</option>
              <option value='CA'>Canada</option>
            </select>
          </label>
          <label>
            Shipping region
            <select
              value={state.values.shippingRegion}
              onChange={(event) => form.setValue('shippingRegion', event.currentTarget.value)}
            >
              <option value=''>Choose a region</option>
              {regions[state.values.shippingCountry].map((region) => (
                <option key={region} value={region}>
                  {region}
                </option>
              ))}
            </select>
          </label>
          <p>{state.validation.fieldErrors.shippingRegion?.[0]}</p>
        </>
      )}
      <button
        type='button'
        onClick={checkOrder}
        disabled={state.submission.status === 'submitting'}
      >
        {state.submission.status === 'submitting' ? 'Checking…' : 'Check order'}
      </button>
      <p>{message}</p>
      {state.validation.formErrors.map((error) => (
        <p key={error}>{error}</p>
      ))}
      <MultiStepForm />
    </section>
  )
}
