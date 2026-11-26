import { defineConfig } from 'tsdown'

export default defineConfig({
  // Public entry point and output directory declared in package.json.
  entry: ['src/index.ts'],
  outDir: 'build/',

  // Publish ESM for runtimes supporting ES2022.
  format: 'esm',
  target: 'es2022',

  // Include TypeScript declarations and source maps for consumers.
  dts: true,
  sourcemap: true,

  // Remove stale artifacts before each build.
  clean: true
})
