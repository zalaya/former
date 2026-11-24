import { defineConfig } from 'vitest/config'

export default defineConfig({
  root: import.meta.dirname,
  test: {
    name: '@former/core',
    environment: 'node',
    include: ['src/**/*.{test,spec}.ts'],
    passWithNoTests: true
  }
})
