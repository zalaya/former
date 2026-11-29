import { Component, signal } from '@angular/core'
import { injectForm } from '@former/angular-adapter'
import { defineForm } from '@former/engine'

const regions: Record<'US' | 'CA', readonly string[]> = {
  US: ['CA', 'NY'],
  CA: ['ON', 'QC']
} as const

@Component({
  selector: 'hard-form',
  standalone: true,
  template: `
    <section>
      <h2>Hard</h2>
      <label>
        Plan
        <select [value]="form.state().values.plan" (change)="changePlan($event)">
          <option value="starter">Starter</option>
          <option value="team">Team</option>
        </select>
      </label>
      <label>
        Seats
        <input
          type="number"
          min="1"
          [value]="form.state().values.seats"
          (input)="changeSeats($event)"
        />
      </label>
      <p>{{ form.state().validation.fieldErrors.seats?.[0] }}</p>
      <label>
        <input
          type="checkbox"
          [checked]="form.state().values.business"
          (change)="changeBusiness($event)"
        />
        Business account
      </label>
      @if (form.state().values.business) {
        <label>
          Company
          <input
            [value]="form.state().values.company"
            (input)="form.setValue('company', inputValue($event))"
          />
        </label>
      }
      <label>
        Billing country
        <select [value]="form.state().values.billingCountry" (change)="changeBillingCountry($event)">
          <option value="US">United States</option>
          <option value="CA">Canada</option>
        </select>
      </label>
      <label>
        Billing region
        <select [value]="form.state().values.billingRegion" (change)="changeBillingRegion($event)">
          <option value="">Choose a region</option>
          @for (region of billingRegions(); track region) {
            <option [value]="region">{{ region }}</option>
          }
        </select>
      </label>
      <p>{{ form.state().validation.fieldErrors.billingRegion?.[0] }}</p>
      <label>
        <input
          type="checkbox"
          [checked]="form.state().values.sameAddress"
          (change)="changeSameAddress($event)"
        />
        Shipping address is the same
      </label>
      @if (!form.state().values.sameAddress) {
        <label>
          Shipping country
          <select
            [value]="form.state().values.shippingCountry"
            (change)="changeShippingCountry($event)"
          >
            <option value="US">United States</option>
            <option value="CA">Canada</option>
          </select>
        </label>
        <label>
          Shipping region
          <select
            [value]="form.state().values.shippingRegion"
            (change)="changeShippingRegion($event)"
          >
            <option value="">Choose a region</option>
            @for (region of shippingRegions(); track region) {
              <option [value]="region">{{ region }}</option>
            }
          </select>
        </label>
        <p>{{ form.state().validation.fieldErrors.shippingRegion?.[0] }}</p>
      }
      <button
        type="button"
        [disabled]="form.state().submission.status === 'submitting'"
        (click)="checkOrder()"
      >
        {{ form.state().submission.status === 'submitting' ? 'Checking…' : 'Check order' }}
      </button>
      <p>{{ message() }}</p>
      @for (error of form.state().validation.formErrors; track error) {
        <p>{{ error }}</p>
      }
    </section>
  `
})
export class HardForm {
  readonly message = signal('')
  readonly form = injectForm(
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
          issues.push({
            message: 'Choose a region for this country',
            path: [{ key: 'billingRegion' }]
          })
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

  billingRegions() {
    return regions[this.form.getValue('billingCountry')]
  }

  shippingRegions() {
    return regions[this.form.getValue('shippingCountry')]
  }

  changePlan(event: Event): void {
    this.form.setValue('plan', (event.target as HTMLSelectElement).value as 'starter' | 'team')
  }

  changeSeats(event: Event): void {
    this.form.setValue('seats', Number((event.target as HTMLInputElement).value))
  }

  changeBusiness(event: Event): void {
    this.form.setValue('business', (event.target as HTMLInputElement).checked)
  }

  changeBillingCountry(event: Event): void {
    const country = (event.target as HTMLSelectElement).value as 'US' | 'CA'
    this.form.setValues({ billingCountry: country, billingRegion: '' })
  }

  changeBillingRegion(event: Event): void {
    this.form.setValue('billingRegion', (event.target as HTMLSelectElement).value)
  }

  changeSameAddress(event: Event): void {
    this.form.setValue('sameAddress', (event.target as HTMLInputElement).checked)
  }

  changeShippingCountry(event: Event): void {
    const country = (event.target as HTMLSelectElement).value as 'US' | 'CA'
    this.form.setValues({ shippingCountry: country, shippingRegion: '' })
  }

  changeShippingRegion(event: Event): void {
    this.form.setValue('shippingRegion', (event.target as HTMLSelectElement).value)
  }

  inputValue(event: Event): string {
    return (event.target as HTMLInputElement).value
  }

  async checkOrder(): Promise<void> {
    const result = await this.form.submit(async (values) => {
      this.message.set(`${values.seats} ${values.plan} seats are ready`)
    })
    if (result.status === 'invalid') this.message.set('')
  }
}
