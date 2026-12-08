import type { DestinationId } from './generation'

export type Canvas = { width: number; height: number }

/** Longest video the agent may plan until destination presets arrive (slice 13). */
export const MAX_VIDEO_SECONDS = 60

const LANDSCAPE: Canvas = { width: 1920, height: 1080 }
const PORTRAIT: Canvas = { width: 1080, height: 1920 }

/** Temporary canvas sizes for video destinations (spec 004). Other kinds arrive in slice 9, presets in 13. */
export function canvasOf(destination: DestinationId): Canvas | undefined {
  if (destination === 'youtube-video' || destination === 'ad') return LANDSCAPE
  if (destination === 'youtube-short' || destination === 'instagram-reel') return PORTRAIT
  return undefined
}
