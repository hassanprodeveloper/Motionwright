import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import speechScript from '../../../../audio/sidecar/speech.py?raw'
import type { AudioRunnerDeps, AudioToolDeps, PresetVoice } from '../ports'
import { createSynthMusic } from './synth-music'
import { createKokoroVoice, createWhisperTranscriber, execWithInput } from './sidecar'
import type { Exec } from './sidecar'

/** The Kokoro preset voices (ADR 0007: presets only). Spoken once the voice module is installed. */
export const PRESET_VOICES: readonly PresetVoice[] = [
  { id: 'af_heart', name: 'Heart', language: 'English (US)' },
  { id: 'af_bella', name: 'Bella', language: 'English (US)' },
  { id: 'af_nicole', name: 'Nicole', language: 'English (US)' },
  { id: 'am_adam', name: 'Adam', language: 'English (US)' },
  { id: 'am_michael', name: 'Michael', language: 'English (US)' },
  { id: 'bf_emma', name: 'Emma', language: 'English (UK)' },
  { id: 'bm_george', name: 'George', language: 'English (UK)' },
]

export type LiveAudioOptions = {
  /** Installed program of a module, or undefined (the module service's `pathOf`). */
  modulePath: (id: string) => Promise<string | undefined>
  /** `<userData>`; the speech script is written under `<root>/tools/speech-runtime/`. */
  root: string
  exec?: Exec
}

/**
 * The real audio ports (spec 052 Phase 2): preset voices, speech engines and music, built from what the
 * Setup page installed. `brandVoice` is wired by the caller from W5's kit store.
 */
export function createLiveAudio(o: LiveAudioOptions): {
  presetVoices: AudioToolDeps['presetVoices']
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
  const common = { python: () => o.modulePath('speech-runtime'), exec }
  const ready = async (...ids: string[]): Promise<boolean> =>
    (await Promise.all(ids.map((id) => o.modulePath(id)))).every((p) => p !== undefined)
  return {
    presetVoices: async () =>
      (await ready('speech-runtime', 'kokoro-voices')) ? [...PRESET_VOICES] : undefined,
    runners: {
      voice: async () =>
        (await ready('speech-runtime', 'kokoro-voices'))
          ? createKokoroVoice({
              ...common,
              script: await script(),
              modelDir: modelDir('kokoro-voices'),
            })
          : undefined,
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
