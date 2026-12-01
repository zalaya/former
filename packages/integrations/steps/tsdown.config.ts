import { defineConfig } from 'tsdown'

export default defineConfig({
  entry: ['src/index.ts', 'src/react.ts', 'src/vue.ts', 'src/angular.ts'],
  outDir: 'build/',
  format: 'esm',
  target: 'es2022',
  dts: true,
  sourcemap: true,
  clean: true
})
