import type { DestinationId } from './generation'

export type Canvas = { width: number; height: number }

/** Longest video the agent may plan until destination presets arrive (slice 13). */
export const MAX_VIDEO_SECONDS = 60

const LANDSCAPE: Canvas = { width: 1920, height: 1080 }
const PORTRAIT: Canvas = { width: 1080, height: 1920 }

/** Limits of a slider and of a PDF post until destination presets arrive (slice 13). */
export const MAX_SLIDES = 10
export const MAX_PDF_PAGES = 20

const SIZES: Record<DestinationId, Canvas> = {
  'youtube-video': LANDSCAPE,
  ad: LANDSCAPE,
  'youtube-short': PORTRAIT,
  'instagram-reel': PORTRAIT,
  poster: { width: 1080, height: 1620 },
  'instagram-post': { width: 1080, height: 1350 },
  'linkedin-post': { width: 1200, height: 627 },
  'instagram-carousel': { width: 1080, height: 1350 },
  'linkedin-document': { width: 1080, height: 1350 },
}

/** Temporary canvas sizes for every destination (specs 004 and 009); presets replace them in slice 13. */
export function canvasOf(destination: DestinationId): Canvas {
  return SIZES[destination]
}
