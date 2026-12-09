import type { RenderEvent, RenderStage } from '@shared/render'

export type RenderRequest = {
  /** Folder holding the composition (entry file index.html). */
  compositionDir: string
  /** Where the video is written. The parent folder may not exist yet. */
  outFile: string
  /** Draft is fast and rough; final is full quality. The adapter decides what that means. */
  stage: RenderStage
  /** Footage files to use. Always empty in v1; the editing phase needs no new capability (ADR 0003). */
  footage: readonly string[]
  /** Frame rate of the final render, from the destination preset. Draft always uses a low rate. */
  fps?: number
  signal: AbortSignal
}

/**
 * Capability (ADR 0003): composition folder to video file. Every adapter ends a render with exactly one
 * `done` or `error`, stops promptly when the signal aborts (no leftover processes), and never throws.
 */
export type Renderer = { render: (request: RenderRequest) => AsyncIterable<RenderEvent> }
