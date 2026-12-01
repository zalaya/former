import { defineConfig } from '@playwright/test'
import { baseConfig } from '../../../../playwright.config'

export default defineConfig({
  ...baseConfig,
  testDir: '.',
  use: {
    ...baseConfig.use,
    baseURL: 'http://127.0.0.1:4175'
  },
  webServer: {
    ...baseConfig.webServer,
    command: 'bun run e2e:serve',
    url: 'http://127.0.0.1:4175'
  }
})
