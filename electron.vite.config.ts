import { resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, externalizeDepsPlugin } from 'electron-vite'

const shared = { '@shared': resolve('src/shared') }

export default defineConfig({
  main: {
    // The Material package ships extensionless ESM imports that Node cannot load, so it is bundled.
    plugins: [externalizeDepsPlugin({ exclude: ['zod', '@material/material-color-utilities'] })],
    // The speech engine runs in its own utility process, so it is a second entry beside the app's
    // (ADR 0028); the host forks `out/main/stt-worker.js`.
    build: {
      rollupOptions: {
        input: {
          index: resolve('src/main/index.ts'),
          'stt-worker': resolve('src/main/dictation/stt-worker.ts'),
        },
      },
    },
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
