import { Component } from '@angular/core'
import { bootstrapApplication } from '@angular/platform-browser'
import { injectForm } from '@former/angular-adapter'
import { defineForm } from '@former/engine'

@Component({
  selector: 'former-app',
  standalone: true,
  template: `
    <main>
      <label>
        Name
        <input
          [value]="form.state().values.name"
          (input)="form.setValue('name', $any($event.target).value)"
        />
      </label>
      <p>Hello, {{ form.state().values.name || 'stranger' }}!</p>
    </main>
  `
})
class App {
  readonly form = injectForm(
    defineForm({
      fields: {
        name: { initialValue: '' }
      }
    })
  )
}

bootstrapApplication(App)
