import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { mkdir, writeFile } from 'node:fs/promises'
import { app } from 'electron'
import { createStateStore } from '../modules/state'
import speechScript from './sidecar/speech.py?raw'
import { execWithInput } from './sidecar'
import { createSpeech } from './speech-modules'

/** Real wiring: the runtime and models the Setup page installed under `<userData>/tools`. */
export function createRealSpeech() {
  const tools = join(app.getPath('userData'), 'tools')
  const state = createStateStore(tools)
  return createSpeech({
    installed: async (id) => {
      const entry = (await state.load()).installed[id]
      return entry && existsSync(entry.binPath) ? entry.binPath : undefined
    },
    script: async () => {
      const file = join(tools, 'speech-runtime', 'speech.py')
      await mkdir(dirname(file), { recursive: true })
      await writeFile(file, speechScript) // our own code, rewritten so the app and the script never drift apart
      return file
    },
    exec: execWithInput(),
  })
}
