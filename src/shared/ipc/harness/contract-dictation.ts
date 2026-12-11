import { z } from 'zod'
import { DictationEvent, SpeechModelManifest } from '../../dictation/types'

/** Orca's SpeechModelState: one model's download state, from its module (spec 057). */
export const SpeechModelState = z.object({
  id: z.string(),
  status: z.enum(['not-downloaded', 'downloading', 'extracting', 'ready', 'error']),
  /** 0..1 while downloading. */
  progress: z.number().min(0).max(1).optional(),
  error: z.string().optional(),
})
export type SpeechModelState = z.infer<typeof SpeechModelState>

export const MicPermission = z.object({
  status: z.enum(['granted', 'denied', 'unsupported']),
  /** macOS opened Privacy & Security instead of asking (access was refused before). */
  openedSystemSettings: z.boolean().optional(),
})
export type MicPermission = z.infer<typeof MicPermission>

const Session = z.object({ sessionId: z.string().min(1) })

/**
 * On-device dictation (spec 057, port of Orca's `speech:*` channels). Model files are modules; these
 * channels wrap them by speech-model id. Audio normally arrives on the preload's MessagePort
 * (`dictation:audioPort`, an `ipcRenderer.postMessage` outside this contract); `dictation:feed` is the
 * fallback for cloud sessions and a refused port.
 */
export const dictationContract = {
  /** Every catalog model the host can run, retired ones included (they carry `replacedBy`). */
  'dictation:catalog': { input: z.void(), output: z.array(SpeechModelManifest) },
  'dictation:modelStates': { input: z.void(), output: z.array(SpeechModelState) },
  /** Resolves when the download ends; progress arrives on `dictation:modelState`. */
  'dictation:downloadModel': { input: z.object({ modelId: z.string() }), output: z.void() },
  'dictation:cancelDownload': { input: z.object({ modelId: z.string() }), output: z.void() },
  /** Unloads the engine first when it holds this model. */
  'dictation:deleteModel': { input: z.object({ modelId: z.string() }), output: z.void() },
  /** Asks for the microphone on macOS when not yet decided. */
  'dictation:micPermission': { input: z.void(), output: MicPermission },
  /** `directAudio`: the session took the preload's port, so frames skip `dictation:feed`. */
  'dictation:start': {
    input: Session.extend({ modelId: z.string().min(1) }),
    output: z.object({ directAudio: z.boolean() }),
  },
  /** Float32 PCM as bytes; resolves true when a cloud session's upload cap is full. */
  'dictation:feed': {
    input: Session.extend({ samples: z.instanceof(Uint8Array), sampleRate: z.number().positive() }),
    output: z.boolean(),
  },
  /** Transcribes what is left and ends with `stopped`. */
  'dictation:stop': { input: Session, output: z.void() },
  /** Drops the session's audio and any text not returned yet. */
  'dictation:cancel': { input: Session, output: z.void() },
} as const

export const dictationEvents = {
  'dictation:event': DictationEvent,
  'dictation:modelState': SpeechModelState,
} as const
