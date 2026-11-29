import { Component } from '@angular/core'
import { bootstrapApplication } from '@angular/platform-browser'
import { EasyForm } from '@/easy-form'
import { HardForm } from '@/hard-form'
import { MediumForm } from '@/medium-form'

@Component({
  selector: 'former-app',
  standalone: true,
  imports: [EasyForm, MediumForm, HardForm],
  template: `
    <main>
      <easy-form />
      <medium-form />
      <hard-form />
    </main>
  `
})
class App {}

bootstrapApplication(App)
