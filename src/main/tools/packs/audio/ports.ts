import type { BrandVoice } from '@shared/brand-voice'
import { notImplemented } from '../../../harness/not-implemented'
import type { SpeakProgress } from './clone/eta'
import type { Mood, ScriptLine, Sentence, Word } from './schemas'

/** Per call limits for the speech sidecar: cancel kills the process; `timeoutMs` bounds one call. */
export type CallOptions = { signal?: AbortSignal | undefined; timeoutMs?: number | undefined }

/**
 * Speaks a part of the script in a voice (a sample `pack-<id>` or an own voice `own-<id>`, spec 058). Writes a WAV
 * file and measures each sentence from the audio. `onSpeak` reports each finished take, for the time estimate.
 */
export type Voice = {
  speak: (
    r: {
      text: string
      lines?: ScriptLine[]
      voiceId: string
      speed: number
      outFile: string
      onSpeak?: ((p: SpeakProgress) => void) | undefined
    } & CallOptions,
  ) => Promise<{ file: string; seconds: number; sentences: Sentence[] }>
  /** Changes when the voice's reference audio or the engine changes; part of the checkpoint hash (spec 058 AC-7). */
  fingerprint?: (voiceId: string) => Promise<string>
}
/** Word times from audio (Whisper module); used for recordings and to sharpen caption timing. */
export type Transcriber = { transcribe: (file: string, opts?: CallOptions) => Promise<Word[]> }
/** Makes a track of an exact length; the same request gives the same file (seeded). */
export type Music = {
  generate: (r: {
    seconds: number
    mood: Mood
    seed: number
    outFile: string
  }) => Promise<{ file: string }>
}

/** An own voice the user added (spec 058): spoken as `own-<id>`. */
export type OwnVoiceInfo = { id: string; name: string; seconds: number }

/**
 * What the audio tools read beyond `ToolContext` (library elements and voice-pack samples come from `ctx.elements`).
 * `brandVoice` comes from the brand kit store; the other two from the voice engine and the own-voice store.
 */
export type AudioToolDeps = {
  /** The user's own voices. */
  ownVoices: () => Promise<OwnVoiceInfo[]>
  /** Why the voice engine cannot speak right now (not installed, not working), or undefined when it can. */
  engineBlocker: () => Promise<string | undefined>
  /** The voice of a brand kit, if it has one (W5 `BrandVoice`). */
  brandVoice: (brandKitId: string) => Promise<BrandVoice | undefined>
}

/**
 * What the audio job runners need. `voice` is Chatterbox over the voice-engine module (spec 058); `transcriber` is
 * Whisper from `speech-runtime` and `whisper-small-en`; undefined = not installed.
 * A recording's length comes from its resolved element's `seconds` (W7), never from ffprobe.
 */
export type AudioRunnerDeps = {
  voice: () => Promise<Voice | undefined>
  transcriber: () => Promise<Transcriber | undefined>
  music: Music
}

export const liveAudioToolDeps: AudioToolDeps = {
  ownVoices: () => notImplemented('audio ownVoices (wired in Phase 2)'),
  engineBlocker: () => notImplemented('audio engineBlocker (wired in Phase 2)'),
  brandVoice: () => notImplemented('audio brandVoice (wired in Phase 2)'),
}

export const liveAudioRunnerDeps: AudioRunnerDeps = {
  voice: () => notImplemented('audio voice (wired in Phase 2)'),
  transcriber: () => notImplemented('audio transcriber (wired in Phase 2)'),
  music: { generate: () => notImplemented('audio music (wired in Phase 2)') },
}
