import { resolve } from 'node:path'
import { defineConfig, mergeConfig } from 'vitest/config'
import sharedConfig from '../../../vitest.config.ts'

export default mergeConfig(
  sharedConfig,
  defineConfig({
    root: resolve(import.meta.dirname),
    test: {
      include: ['tests/**/*.test.{ts,tsx}'],
      environment: 'jsdom'
    }
  })
)
