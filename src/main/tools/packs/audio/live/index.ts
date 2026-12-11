import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import speechScript from '../../../../audio/sidecar/speech.py?raw'
import { createOwnStore, OWN_VOICES_DIR } from '../../../../voices/own-store'
import { engineBlocker } from '../clone/chatterbox-voice'
import type { AudioRunnerDeps, AudioToolDeps } from '../ports'
import { createSynthMusic } from './synth-music'
import { createWhisperTranscriber, execWithInput } from './sidecar'
import { createLivePort, createLiveVoice } from './voice-engine'
import type { Exec } from './sidecar'

export type LiveAudioOptions = {
  /** Installed program of a module, or undefined (the module service's `pathOf`). */
  modulePath: (id: string) => Promise<string | undefined>
  /** `<userData>`; the speech script is written under `<root>/tools/speech-runtime/`. */
  root: string
  /** `<userData>/data`, where own voices are kept. */
  dataDir: string
  exec?: Exec
}

/**
 * The real audio ports: voices through Chatterbox (spec 058), Whisper and synth music, built from what the Setup page
 * installed. `brandVoice` is wired by the caller from the brand kit store.
 */
export function createLiveAudio(o: LiveAudioOptions): {
  tools: Pick<AudioToolDeps, 'ownVoices' | 'engineBlocker'>
  runners: AudioRunnerDeps
} {
  const exec = o.exec ?? execWithInput()
  const script = async (): Promise<string> => {
    const file = join(o.root, 'tools', 'speech-runtime', 'speech.py')
    await mkdir(dirname(file), { recursive: true })
    await writeFile(file, speechScript) // our own code, rewritten so the app and the script never drift apart
    return file
  }
  const modelDir = (id: string) => async (): Promise<string | undefined> => {
    const file = await o.modulePath(id)
    return file ? dirname(file) : undefined
  }
  const port = createLivePort(o)
  const voice = createLiveVoice({ ...o, port })
  const own = createOwnStore(join(o.dataDir, OWN_VOICES_DIR))
  const common = { python: () => o.modulePath('speech-runtime'), exec }
  const ready = async (...ids: string[]): Promise<boolean> =>
    (await Promise.all(ids.map((id) => o.modulePath(id)))).every((p) => p !== undefined)
  return {
    tools: {
      ownVoices: async () =>
        (await own.list()).map((v) => ({ id: v.id, name: v.name, seconds: v.seconds })),
      engineBlocker: () => engineBlocker(port),
    },
    runners: {
      voice: async () => voice,
      transcriber: async () =>
        (await ready('speech-runtime', 'whisper-small-en'))
          ? createWhisperTranscriber({
              ...common,
              script: await script(),
              modelDir: modelDir('whisper-small-en'),
            })
          : undefined,
      music: createSynthMusic(),
    },
  }
}
