import { Component } from '@angular/core'
import { injectForm } from '@former/angular-adapter'
import { defineForm } from '@former/engine'

@Component({
  selector: 'easy-form',
  standalone: true,
  template: `
    <section>
      <h2>Easy</h2>
      <label>
        First name
        <input
          [value]="form.state().values.firstName"
          (input)="form.setValue('firstName', inputValue($event))"
        />
      </label>
      <label>
        Last name
        <input
          [value]="form.state().values.lastName"
          (input)="form.setValue('lastName', inputValue($event))"
        />
      </label>
      <p>Hello, {{ form.state().values.firstName }} {{ form.state().values.lastName }}</p>
    </section>
  `
})
export class EasyForm {
  readonly form = injectForm(
    defineForm({
      fields: {
        firstName: { initialValue: '' },
        lastName: { initialValue: '' }
      }
    })
  )

  inputValue(event: Event): string {
    return (event.target as HTMLInputElement).value
  }
}
