import { Component, signal } from '@angular/core'
import { injectForm } from '@former/angular-adapter'
import { defineForm } from '@former/engine'

@Component({
  selector: 'medium-form',
  standalone: true,
  template: `
    <section>
      <h2>Medium</h2>
      <label>
        Email
        <input
          type="email"
          [value]="form.state().values.email"
          (input)="form.setValue('email', inputValue($event))"
        />
      </label>
      <p>{{ form.state().validation.fieldErrors.email?.[0] }}</p>
      <label>
        Password
        <input
          type="password"
          [value]="form.state().values.password"
          (input)="form.setValue('password', inputValue($event))"
        />
      </label>
      <p>{{ form.state().validation.fieldErrors.password?.[0] }}</p>
      <button
        type="button"
        [disabled]="form.state().submission.status === 'submitting'"
        (click)="login()"
      >
        {{ form.state().submission.status === 'submitting' ? 'Signing in…' : 'Log in' }}
      </button>
      <p>{{ message() }}</p>
    </section>
  `
})
export class MediumForm {
  readonly form = injectForm(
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
  readonly message = signal('')

  inputValue(event: Event): string {
    return (event.target as HTMLInputElement).value
  }

  async login(): Promise<void> {
    const result = await this.form.submit(async (values) => {
      this.message.set(`Ready to log in as ${values.email}`)
    })
    if (result.status === 'invalid') this.message.set('')
  }
}
