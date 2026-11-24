import { describe, expect, it } from 'vitest'
import { version } from '@/index'
import packageJson from '../package.json'

describe('@former/core', () => {
  it('exports the version declared in the package manifest', () => {
    expect(version).toBe(packageJson.version)
  })
})
