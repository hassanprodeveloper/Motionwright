import type { Canvas } from '@shared/canvas'
import type { Finding } from '@shared/checks'
import type { Kind } from '@shared/generation'

export type GuardRequest = {
  /** The composition folder; its entry file is index.html. */
  compositionDir: string
  canvas: Canvas
  kind: Kind
}

/**
 * Capability (ADR 0003): inspects a composition before it is rendered. Every adapter returns only
 * error and warning findings, never changes the composition, and may reject when it cannot run
 * (the runner turns that into a note, never a failed build).
 */
export type DesignGuard = {
  readonly name: string
  check: (request: GuardRequest) => Promise<Finding[]>
}
