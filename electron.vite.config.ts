import { resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, externalizeDepsPlugin } from 'electron-vite'

const shared = { '@shared': resolve('src/shared') }

export default defineConfig({
  main: {
    plugins: [externalizeDepsPlugin({ exclude: ['zod'] })],
    resolve: { alias: shared },
  },
  preload: {
    plugins: [externalizeDepsPlugin({ exclude: ['zod'] })],
    // Sandboxed preload scripts must be CommonJS; an ESM (.mjs) preload silently never runs.
    build: { rollupOptions: { output: { format: 'cjs', entryFileNames: '[name].cjs' } } },
    resolve: { alias: shared },
  },
  renderer: {
    plugins: [react()],
    resolve: { alias: { ...shared, '@renderer': resolve('src/renderer/src') } },
  },
})
