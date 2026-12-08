import type { Canvas } from '@shared/canvas'
import type { StillEvent, StillKind } from '@shared/still'

export type StillRequest = {
  kind: StillKind
  /** Folder holding the composition: index.html, or slides/NN.html for a slider. */
  compositionDir: string
  canvas: Canvas
  /** Most slides or pages the destination allows (its preset). */
  maxCount: number
  /** Where the files are written. The folder may not exist yet. */
  outDir: string
  signal: AbortSignal
}

/**
 * Capability (ADR 0003): composition folder to PNG, slide PNGs, or PDF with page previews.
 * Every adapter ends an export with exactly one `done` or `error`, stops promptly when the signal aborts
 * (no leftover processes), and never throws. Files are static: no scripts run and nothing is fetched.
 */
export type StillExporter = { export: (request: StillRequest) => AsyncIterable<StillEvent> }
