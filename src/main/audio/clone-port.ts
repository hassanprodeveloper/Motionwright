import { join } from 'node:path'

export type CloneLine = {
  /** Used in file names: letters, digits, `_` and `-` only. */
  id: string
  text: string
  /** Chatterbox `exaggeration` (0 to 2); the engine default when absent. */
  exaggeration?: number
  /** Chatterbox `cfg_weight` (0 to 1); the engine default when absent. */
  cfgWeight?: number
}

export type CloneProgress = {
  lineId: string
  take: number
  done: number
  total: number
  /** Length of the take just finished. */
  seconds?: number
  /** True when the take was already on disk from an earlier run and was not spoken again (spec 047). */
  reused?: boolean
}

export type CloneRequest = {
  /** Absolute path of the reference WAV the voice and delivery are copied from. */
  reference: string
  lines: CloneLine[]
  /** Takes per line, numbered from 1. Take n uses seed `seed + n`. */
  takes: number
  seed: number
  /** Where `<lineId>_t<take>.wav` files are written. Must exist. */
  outDir: string
  /** Keep finished takes when the run fails or is cancelled, and reuse takes already on disk (spec 047). */
  keep?: boolean
  signal?: AbortSignal
  onProgress?: (event: CloneProgress) => void
}

export type CloneTake = { file: string; seconds: number; seed: number }
export type CloneResult = { lines: { id: string; takes: CloneTake[] }[] }

export type CloneStatus =
  | { installed: false }
  | { installed: true; healthy: true }
  | { installed: true; healthy: false; reason: string }

/**
 * Capability (ADR 0003): speaks lines in the voice and delivery of a reference clip, several takes per line.
 * Adapters write mono WAV files and measure each take from the audio itself.
 */
export type CloneVoicePort = {
  readonly name: string
  speak: (request: CloneRequest) => Promise<CloneResult>
  status: () => Promise<CloneStatus>
}

export type CloneErrorCode =
  'EngineNotInstalled' | 'ReferenceMissing' | 'Cancelled' | 'EngineFailed'

/** Every failure of a CloneVoicePort is one of these, with a plain-language message. */
export class CloneError extends Error {
  readonly code: CloneErrorCode
  constructor(code: CloneErrorCode, message: string) {
    super(message)
    this.name = 'CloneError'
    this.code = code
  }
}

export const LINE_ID = /^[A-Za-z0-9_-]+$/
export const takeFile = (outDir: string, lineId: string, take: number): string =>
  join(outDir, `${lineId}_t${String(take)}.wav`)
