import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { app } from 'electron'
import { resolveBundledPath } from '../modules/bundled-path'
import { loadManifests } from '../modules/registry'
import { createStateStore } from '../modules/state'
import { createHyperframesRenderer } from './hyperframes'
import type { RenderTools } from './hyperframes-args'
import type { Renderer } from './port'

const NEEDED = ['browser', 'ffmpeg', 'ffprobe'] as const

/** Real-process wiring: Hyperframes on the app's own Node, with the tools the setup page downloaded. */
export function createRealRenderer(): Renderer {
  const toolsDir = join(app.getPath('userData'), 'tools')
  const state = createStateStore(toolsDir)
  const manifests = loadManifests()
  return createHyperframesRenderer({
    target: () => ({
      file: process.execPath,
      args: [
        resolveBundledPath(
          app.getAppPath(),
          'node_modules',
          'hyperframes',
          'bin',
          'hyperframes.mjs',
        ),
      ],
    }),
    tools: async () => {
      const installed = (await state.load()).installed
      const paths: Partial<Record<(typeof NEEDED)[number], string>> = {}
      for (const id of NEEDED) {
        const entry = installed[id]
        const version = manifests.find((m) => m.id === id)?.version
        if (!entry || entry.version !== version || !existsSync(entry.binPath))
          return { missing: id === 'browser' ? 'The browser engine' : id }
        paths[id] = entry.binPath
      }
      return paths as RenderTools
    },
  })
}
