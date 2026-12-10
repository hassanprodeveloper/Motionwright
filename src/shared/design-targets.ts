import { z } from 'zod'

/**
 * Where a creative output goes (spec 051): canvas, safe area and limits. Tool input, not chat state (ADR 0023).
 * Safe-area values are app defaults unless noted; they are not platform guarantees.
 */
export const Size = z.object({
  width: z.number().int().positive(),
  height: z.number().int().positive(),
})
export type Size = z.infer<typeof Size>

/** Custom canvas on an image target (lead decision): explicit width and height, both in this range. */
export const CUSTOM_SIZE = { min: 200, max: 4096 } as const
const side = z.number().int().min(CUSTOM_SIZE.min).max(CUSTOM_SIZE.max)
export const CustomSize = z.object({ width: side, height: side })

const fraction = z.number().min(0).max(0.5)
/** Insets as a fraction of the canvas; text and logos stay inside. */
export const SafeInsets = z.object({
  top: fraction,
  right: fraction,
  bottom: fraction,
  left: fraction,
})
export type SafeInsets = z.infer<typeof SafeInsets>
const unit = z.number().min(0).max(1)
/** A region the platform covers (for example the YouTube timestamp), as fractions of the canvas. */
export const KeepOut = z.object({ label: z.string(), x: unit, y: unit, w: unit, h: unit })
export type KeepOut = z.infer<typeof KeepOut>

export const StillFormat = z.enum(['png', 'jpg', 'pdf'])
export type StillFormat = z.infer<typeof StillFormat>

export const DesignTargetId = z.enum([
  'youtube-thumbnail',
  'poster',
  'ad-square',
  'ad-landscape',
  'ad-vertical',
  'instagram-post',
  'instagram-story',
  'linkedin-post',
  'carousel',
  'pdf-post',
])
export type DesignTargetId = z.infer<typeof DesignTargetId>

export type DesignTarget = {
  id: DesignTargetId
  label: string
  canvas: Size
  safe: SafeInsets
  keepOut: KeepOut[]
  /** single: index.html · slides: slides/01.html.. · pages: index.html with <section class="page"> per page. */
  layout: 'single' | 'slides' | 'pages'
  maxPages: number
  formats: StillFormat[]
}

const EVEN: SafeInsets = { top: 0.05, right: 0.05, bottom: 0.05, left: 0.05 }
const VERTICAL: SafeInsets = { top: 0.14, right: 0.06, bottom: 0.2, left: 0.06 }
const single = (
  id: DesignTargetId,
  label: string,
  width: number,
  height: number,
  safe = EVEN,
): DesignTarget => ({
  id,
  label,
  canvas: { width, height },
  safe,
  keepOut: [],
  layout: 'single',
  maxPages: 1,
  formats: ['png', 'jpg'],
})

export const DESIGN_TARGETS: Record<DesignTargetId, DesignTarget> = {
  'youtube-thumbnail': {
    ...single('youtube-thumbnail', 'YouTube thumbnail', 1280, 720),
    keepOut: [{ label: 'video length badge', x: 0.82, y: 0.84, w: 0.18, h: 0.16 }],
  },
  poster: single('poster', 'Poster', 1080, 1620),
  'ad-square': single('ad-square', 'Square ad', 1080, 1080),
  'ad-landscape': single('ad-landscape', 'Landscape ad', 1200, 628),
  'ad-vertical': single('ad-vertical', 'Vertical ad', 1080, 1920, VERTICAL),
  'instagram-post': single('instagram-post', 'Instagram post', 1080, 1350),
  'instagram-story': single('instagram-story', 'Instagram story', 1080, 1920, VERTICAL),
  'linkedin-post': single('linkedin-post', 'LinkedIn post', 1200, 628),
  carousel: {
    ...single('carousel', 'Carousel (slider)', 1080, 1350),
    layout: 'slides',
    maxPages: 10,
  },
  'pdf-post': {
    ...single('pdf-post', 'PDF post', 1080, 1350),
    layout: 'pages',
    maxPages: 20,
    formats: ['pdf'],
  },
}

export const VideoTargetId = z.enum([
  'youtube-video',
  'youtube-short',
  'instagram-reel',
  'square-video',
])
export type VideoTargetId = z.infer<typeof VideoTargetId>

export type VideoTarget = {
  id: VideoTargetId
  label: string
  canvas: Size
  safe: SafeInsets
  fps: number
  maxSeconds: number
}

const video = (
  id: VideoTargetId,
  label: string,
  width: number,
  height: number,
  maxSeconds: number,
): VideoTarget => ({
  id,
  label,
  canvas: { width, height },
  safe: height > width ? VERTICAL : EVEN,
  fps: 30,
  maxSeconds,
})

export const VIDEO_TARGETS: Record<VideoTargetId, VideoTarget> = {
  'youtube-video': video('youtube-video', 'YouTube video', 1920, 1080, 600),
  'youtube-short': video('youtube-short', 'YouTube Short', 1080, 1920, 60),
  'instagram-reel': video('instagram-reel', 'Instagram Reel', 1080, 1920, 90),
  'square-video': video('square-video', 'Square video', 1080, 1080, 120),
}
