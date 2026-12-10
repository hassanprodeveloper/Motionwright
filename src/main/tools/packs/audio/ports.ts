import type { ElementRef } from '@shared/elements'
import { notImplemented } from '../../../harness/not-implemented'
import type { Mood, ScriptLine, Sentence, Word } from './schemas'

/** Speaks preset voices only (ADR 0007). Writes a WAV file and measures each sentence from the audio. */
export type Voice = {
  speak: (r: {
    text: string
    lines?: ScriptLine[]
    voiceId: string
    speed: number
    outFile: string
  }) => Promise<{ file: string; seconds: number; sentences: Sentence[] }>
}
/** Word times from audio (Whisper module); used for recordings and to sharpen caption timing. */
export type Transcriber = { transcribe: (file: string) => Promise<Word[]> }
/** Makes a track of an exact length; the same request gives the same file (seeded). */
export type Music = {
  generate: (r: {
    seconds: number
    mood: Mood
    seed: number
    outFile: string
  }) => Promise<{ file: string }>
}

export type PresetVoice = { id: string; name: string; language: string }

/**
 * A brand kit's voice (lead decision, review round 1; W5's brand-kit schema): a Kokoro preset, or a voice
 * element (a recording). Mirrored here until W5 exports it; then import it from `@shared/brand-kit`.
 */
export type KitVoice =
  { kind: 'preset'; id: string; speed?: number } | { kind: 'element'; ref: ElementRef }

/**
 * What the audio tools read beyond `ToolContext` (library elements come from `ctx.elements`). Phase 2 wires
 * `presetVoices` from the installed Kokoro module (`ctx.modulePath`) and `brandVoice` from W5's kit store.
 */
export type AudioToolDeps = {
  /** Preset voices of the installed speech module, or undefined when the module is not installed. */
  presetVoices: () => Promise<PresetVoice[] | undefined>
  /** The voice of a brand kit, if it has one. */
  brandVoice: (brandKitId: string) => Promise<KitVoice | undefined>
}

/**
 * What the audio job runners need. Phase 2 builds `voice`/`transcriber` from `modulePath('speech-runtime')`,
 * `kokoro-voices` and `whisper-small-en` (old `src/main/audio/speech-modules.ts`); undefined = not installed.
 */
export type AudioRunnerDeps = {
  voice: () => Promise<Voice | undefined>
  transcriber: () => Promise<Transcriber | undefined>
  music: Music
  /** Length in seconds of a WAV or other audio file. */
  probeSeconds: (file: string) => Promise<number>
}

export const liveAudioToolDeps: AudioToolDeps = {
  presetVoices: () => notImplemented('audio presetVoices (wired in Phase 2)'),
  brandVoice: () => notImplemented('audio brandVoice (wired in Phase 2)'),
}

export const liveAudioRunnerDeps: AudioRunnerDeps = {
  voice: () => notImplemented('audio voice (wired in Phase 2)'),
  transcriber: () => notImplemented('audio transcriber (wired in Phase 2)'),
  music: { generate: () => notImplemented('audio music (wired in Phase 2)') },
  probeSeconds: (file) => notImplemented(`audio probeSeconds(${file})`),
}
