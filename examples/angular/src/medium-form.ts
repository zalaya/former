import { Component, signal } from '@angular/core'
import { injectField, injectForm } from '@former/angular-adapter'
import { defineForm } from '@former/engine'

@Component({
  selector: 'medium-form',
  standalone: true,
  template: `
    <section>
      <h2>Medium</h2>
      <label [for]="email.id">Email</label>
      <input
        type="email"
        [id]="email.inputProps().id"
        [name]="email.inputProps().name"
        [value]="email.state().value"
        [attr.aria-invalid]="email.inputProps()['aria-invalid']"
        [attr.aria-describedby]="email.inputProps()['aria-describedby']"
        (input)="email.onInput($event)"
        (blur)="email.blur()"
      />
      <span [id]="email.descriptionProps?.id">Used for sign in</span>
      @if (email.error()) {
        <p [id]="email.errorProps.id" role="alert">{{ email.error() }}</p>
      }
      <label [for]="password.id">Password</label>
        <input
          type="password"
          [id]="password.inputProps().id"
          [name]="password.inputProps().name"
          [value]="password.state().value"
          [attr.aria-invalid]="password.inputProps()['aria-invalid']"
          [attr.aria-describedby]="password.inputProps()['aria-describedby']"
          (input)="password.onInput($event)"
          (blur)="password.blur()"
        />
      @if (password.error()) {
        <p [id]="password.errorProps.id" role="alert">{{ password.error() }}</p>
      }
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
  readonly message = signal('')
  readonly email = injectField(this.form, 'email')
  readonly password = injectField(this.form, 'password')

  async login(): Promise<void> {
    const result = await this.form.submit(async (values) => {
      this.message.set(`Ready to log in as ${values.email}`)
    })
    if (result.status === 'invalid') this.message.set('')
  }
}
