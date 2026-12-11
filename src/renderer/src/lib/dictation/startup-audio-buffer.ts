// Adapted from Orca src/renderer/src/components/dictation/use-audio-capture.ts (MIT, © 2026 Lovecast Inc.).
import { START_DICTATION_TIMEOUT_MS } from '@shared/dictation/finish-deadlines'
import { DICTATION_SAMPLE_RATE } from './constants'

type BufferedAudioChunk = { samples: Float32Array; sessionId: string }

// Holds everything said while the model loads, for as long as the host waits for it to load.
const MAX_BUFFERED_AUDIO_SECONDS = START_DICTATION_TIMEOUT_MS / 1000
const MAX_BUFFERED_AUDIO_BYTES = 8 * 1024 * 1024

/** What was said while the speech engine was still starting, bounded so a hung start can't grow memory. */
export class StartupAudioBuffer {
  /** While true, frames queue here instead of going to the host. */
  buffering = false
  private chunks: BufferedAudioChunk[] = []
  private bytes = 0
  private seconds = 0
  private generation = 0

  reset(): void {
    this.generation += 1
    this.chunks = []
    this.bytes = 0
    this.seconds = 0
  }

  /** Stops buffering and drops what was held. */
  discard(): void {
    this.buffering = false
    this.reset()
  }

  append(chunk: BufferedAudioChunk): void {
    this.chunks.push(chunk)
    this.bytes += chunk.samples.byteLength
    this.seconds += chunk.samples.length / DICTATION_SAMPLE_RATE
    while (
      this.chunks.length > 0 &&
      (this.bytes > MAX_BUFFERED_AUDIO_BYTES || this.seconds > MAX_BUFFERED_AUDIO_SECONDS)
    ) {
      this.shift()
    }
  }

  private shift(): BufferedAudioChunk | undefined {
    const chunk = this.chunks.shift()
    if (chunk) {
      this.bytes -= chunk.samples.byteLength
      this.seconds -= chunk.samples.length / DICTATION_SAMPLE_RATE
    }
    return chunk
  }

  /** Sends the held audio in order; live frames keep queuing behind it until the drain ends. */
  async flush(feed: (samples: Float32Array, sessionId: string) => Promise<unknown>): Promise<void> {
    const flushGeneration = this.generation
    try {
      while (this.generation === flushGeneration && this.chunks.length > 0) {
        const chunk = this.shift()
        if (!chunk) break
        await feed(chunk.samples, chunk.sessionId)
      }
    } finally {
      if (this.generation === flushGeneration) this.discard()
    }
  }
}
