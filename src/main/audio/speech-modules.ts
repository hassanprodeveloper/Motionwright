import { dirname } from 'node:path'
import { createWhisperTranscriber } from './sidecar'
import type { Exec } from './sidecar'
import type { Transcriber } from './transcriber-port'

type Deps = {
  /** Executable path of an installed, existing module, or undefined. */
  installed: (id: string) => Promise<string | undefined>
  /** Writes speech.py next to the runtime and returns its path. */
  script: () => Promise<string>
  exec: Exec
}

/** Which speech capabilities exist right now, from what the Setup page installed (never assumed). */
export function createSpeech(deps: Deps) {
  const modelDir = (id: string) => async (): Promise<string | undefined> => {
    const file = await deps.installed(id)
    return file ? dirname(file) : undefined
  }
  const common = { python: () => deps.installed('speech-runtime'), exec: deps.exec }
  return {
    transcriber: async (): Promise<Transcriber | undefined> =>
      (await deps.installed('speech-runtime')) && (await deps.installed('whisper-small-en'))
        ? createWhisperTranscriber({
            ...common,
            script: await deps.script(),
            modelDir: modelDir('whisper-small-en'),
          })
        : undefined,
  }
}
