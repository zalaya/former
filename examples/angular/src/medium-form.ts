import { Component, signal } from '@angular/core'
import { injectField, injectForm } from '@former/angular-adapter'
import { defineForm } from '@former/engine'

@Component({
  selector: 'medium-form',
  standalone: true,
  template: `
    <section>
      <h2>Medium</h2>
      <form novalidate (submit)="submit($event)">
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
      <label [for]="nickname.id">Nickname</label>
      <input
        type="text"
        [id]="nickname.inputProps().id"
        [name]="nickname.inputProps().name"
        [value]="nickname.state().value"
        [attr.aria-invalid]="nickname.inputProps()['aria-invalid']"
        [attr.aria-describedby]="nickname.inputProps()['aria-describedby']"
        (input)="nickname.onInput($event)"
        (blur)="nickname.blur()"
      />
      <h3>Additional contacts</h3>
      @for (item of contacts.items; track item.id) {
        <div>
          <label [for]="'contact-' + item.id">Contact email</label>
          <input
            type="email"
            [id]="'contact-' + item.id"
            [value]="getContactEmail(item.index)"
            [attr.aria-invalid]="getContactError(item.index) ? true : undefined"
            [attr.aria-describedby]="getContactError(item.index) ? 'contact-error-' + item.id : undefined"
            (input)="setContactEmail(item.index, $event)"
            (blur)="blurContact(item.index)"
          />
          @if (getContactError(item.index); as error) {
            <p [id]="'contact-error-' + item.id" role="alert">{{ error }}</p>
          }
          <button type="button" [disabled]="item.index === 0" (click)="contacts.move(item.id, item.index - 1)">
            Move up
          </button>
          <button type="button" (click)="contacts.remove(item.id)">Remove contact</button>
        </div>
      }
      <button type="button" (click)="contacts.append()">Add contact</button>
      @if (email.error()) {
        <p [id]="email.errorProps.id" role="alert">{{ email.error() }}</p>
      }
      @if (password.state().visible) {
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
      }
      @for (error of form.state().serverErrors.formErrors; track error) {
        <p role="alert">{{ error }}</p>
      }
      <button
        type="submit"
        [disabled]="form.state().submission.status === 'submitting'"
      >
        {{ form.state().submission.status === 'submitting' ? 'Signing in…' : 'Log in' }}
      </button>
      <button type="button" (click)="loadExample()">
        {{ form.state().initialization.status === 'loading' ? 'Loading…' : 'Load example values' }}
      </button>
      <p>{{ message() }}</p>
      </form>
    </section>
  `
})
export class MediumForm {
  readonly form = injectForm(
    defineForm({
      fields: {
        email: { initialValue: '' },
        password: { initialValue: '' },
        profile: { fields: { nickname: { initialValue: '' } } },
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

        values.contacts.forEach((contact, index) => {
          if (!contact.email.includes('@')) {
            issues.push({
              message: 'Enter a valid contact email address',
              path: ['contacts', index, 'email']
            })
          }
        })

        return issues.length > 0 ? { issues } : { value: values }
      }
    })
  )
  readonly message = signal('')
  readonly email = injectField(this.form, 'email')
  readonly password = injectField(this.form, 'password')
  readonly nickname = injectField(this.form, 'profile.nickname')
  readonly contacts = this.form.array('contacts')

  async loadExample(): Promise<void> {
    await this.form.initialize(async () => ({
      email: 'ada@example.com',
      password: 'password123',
      profile: { nickname: '' },
      contacts: []
    }))
  }

  getContactEmail(index: number): string {
    return this.form.getValue(`contacts[${index}].email`)
  }

  setContactEmail(index: number, event: Event): void {
    const target = event.target
    if (target instanceof HTMLInputElement) {
      void this.form.setValue(`contacts[${index}].email`, target.value)
    }
  }

  getContactError(index: number): string | undefined {
    return this.form.field(`contacts[${index}].email`).state.error
  }

  blurContact(index: number): void {
    void this.form.blur(`contacts[${index}].email`)
  }

  async login(): Promise<void> {
    const result = await this.form.submit(async (values) => {
      if (values.email.endsWith('@taken.test')) {
        this.form.setServerErrors({
          fieldErrors: { email: ['This email is already registered'] }
        })
        return
      }

      this.message.set(`Ready to log in as ${values.email}`)
    })
    if (result.status === 'invalid') this.message.set('')
  }

  async submit(event: Event): Promise<void> {
    event.preventDefault()
    await this.login()
  }
}
