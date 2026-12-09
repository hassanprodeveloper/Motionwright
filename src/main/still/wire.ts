import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { app } from 'electron'
import { loadManifests } from '../modules/registry'
import { createStateStore } from '../modules/state'
import { createChromeStillExporter } from './chrome'
import type { StillExporter } from './port'

/** Real-process wiring: the browser module the setup page downloaded, run directly as a separate process (ADR 0015). */
export function createRealStillExporter(): StillExporter {
  const state = createStateStore(join(app.getPath('userData'), 'tools'))
  const version = loadManifests().find((m) => m.id === 'browser')?.version
  return createChromeStillExporter({
    browser: async () => {
      const entry = (await state.load()).installed['browser']
      if (!entry || entry.version !== version || !existsSync(entry.binPath))
        return { missing: 'The browser engine' }
      return entry.binPath
    },
  })
}
