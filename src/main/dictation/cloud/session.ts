// Adapted from Orca src/main/speech/openai-transcription-client.ts (MIT, © 2026 Lovecast Inc.).
import type { CloudTranscriptionSession } from '../ports'
import {
  CLOUD_TRANSCRIPTION_SAMPLE_RATE,
  MAX_CLOUD_TRANSCRIPTION_SECONDS,
  cloudTranscriptionTimeoutMs,
} from '@shared/dictation/finish-deadlines'
import {
  postTranscription,
  readErrorMessage,
  type CloudTarget,
  type FetchLike,
  type TranscriptionResponse,
} from './http'
import { encodePcm16Wav, resampleToRate } from './wav'

const MAX_SAMPLES = MAX_CLOUD_TRANSCRIPTION_SECONDS * CLOUD_TRANSCRIPTION_SAMPLE_RATE

// gpt-transcribe takes a list of expected languages in place of the singular field others use.
const languageField = (model: string): string =>
  /^gpt-(live-)?transcribe/.test(model) ? 'languages[]' : 'language'

type Deps = {
  fetch: FetchLike
  readTarget: () => Promise<CloudTarget>
  language?: string | undefined
}

export class OpenAiTranscriptionSession implements CloudTranscriptionSession {
  private chunks: Float32Array[] = []
  private samples = 0
  private readonly abort = new AbortController()

  constructor(private readonly deps: Deps) {}

  cancel = (): void => {
    this.chunks = []
    this.samples = 0
    this.abort.abort()
  }

  /** Keeps audio up to the 10-minute upload cap; returns true on the chunk that reaches it. */
  feedAudio = (samples: Float32Array, sampleRate: number): boolean => {
    const room = MAX_SAMPLES - this.samples
    if (this.abort.signal.aborted || room <= 0) return false
    const kept = resampleToRate(samples, sampleRate, CLOUD_TRANSCRIPTION_SAMPLE_RATE).slice(0, room)
    this.samples += kept.length
    this.chunks.push(kept)
    return this.samples === MAX_SAMPLES
  }

  finish = async (): Promise<string> => {
    if (this.chunks.length === 0) return ''
    const target = await this.deps.readTarget()
    const wav = encodePcm16Wav(this.chunks, CLOUD_TRANSCRIPTION_SAMPLE_RATE)
    this.chunks = []
    // No response_format: JSON is the default everywhere, and not every provider accepts the field.
    const form = new FormData()
    form.append('model', target.model)
    if (this.deps.language) form.append(languageField(target.model), this.deps.language)
    form.append('file', new Blob([new Uint8Array(wav)], { type: 'audio/wav' }), 'dictation.wav')
    const timeout = AbortSignal.timeout(cloudTranscriptionTimeoutMs(this.samples))
    try {
      return await this.upload(target, form, AbortSignal.any([this.abort.signal, timeout]))
    } catch (error) {
      if (timeout.aborted && !this.abort.signal.aborted) {
        throw new Error(
          `${target.label} transcription timed out. Check your connection and try again.`,
          { cause: error },
        )
      }
      throw error
    }
  }

  private async upload(target: CloudTarget, form: FormData, signal: AbortSignal): Promise<string> {
    const response = await postTranscription(
      this.deps.fetch,
      target.url,
      target.apiKey,
      form,
      signal,
    )
    const data = (await response.json().catch(() => ({}))) as TranscriptionResponse
    const error = readErrorMessage(data, target.apiKey)
    if (!response.ok) {
      throw new Error(`${target.label} transcription failed: ${error ?? response.statusText}`)
    }
    if (typeof data.text === 'string') return data.text.trim()
    throw new Error(error ?? `${target.label} transcription response did not include text`)
  }
}
