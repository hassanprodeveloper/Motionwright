import { presetOf } from './presets'
import type { Canvas, DestinationId } from './presets/schema'

export type { Canvas }

/** Canvas of a destination, read from its preset (spec 013). */
export function canvasOf(destination: DestinationId): Canvas {
  return presetOf(destination).canvas
}
