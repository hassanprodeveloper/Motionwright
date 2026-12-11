import { z } from 'zod'
import { DESIGN_TARGETS } from './design-targets-still'
import { VIDEO_TARGETS } from './design-targets-video'

/**
 * THE destination registry (spec 051, review round 1): every place an output can go, with canvas, safe area,
 * keep-outs, page/length limits and whether the values were read on an official page (`verified`).
 * Safe areas are app defaults everywhere. W6 keys its platform rules (metadata, notes, sources) by these ids.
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

/** Image targets (image-design pack). */
export const DesignTargetId = z.enum([
  'youtube-thumbnail',
  'poster',
  'ad-square',
  'ad-landscape',
  'ad-vertical',
  'instagram-post',
  'instagram-story',
  'instagram-carousel',
  'linkedin-post',
  'linkedin-document',
])
export type DesignTargetId = z.infer<typeof DesignTargetId>

/** Video targets (video pack). Ids never repeat an image id. */
export const VideoTargetId = z.enum([
  'youtube-video',
  'youtube-short',
  'instagram-reel',
  'instagram-story-video',
  'tiktok-video',
  'video-ad',
  'square-video',
])
export type VideoTargetId = z.infer<typeof VideoTargetId>

/** Any destination. */
export const TargetId = z.union([DesignTargetId, VideoTargetId])
export type TargetId = z.infer<typeof TargetId>

type Common = {
  label: string
  canvas: Size
  safe: SafeInsets
  keepOut: KeepOut[]
  /** True only when canvas and limits were read on an official page; app defaults are false. */
  verified: boolean
  maxBytes?: number
}

export type DesignTarget = Common & {
  id: DesignTargetId
  media: 'still'
  /** single: index.html · slides: slides/01.html.. · pages: index.html with <section class="page"> per page. */
  layout: 'single' | 'slides' | 'pages'
  maxPages: number
  formats: StillFormat[]
}

export type VideoTarget = Common & {
  id: VideoTargetId
  media: 'video'
  fps: number
  /** Seconds the app builds at most. */
  maxSeconds: number
  /** Seconds of a long video joined from segments (spec 054); each segment stays within `maxSeconds`. */
  maxJoinedSeconds: number
}

export type Target = DesignTarget | VideoTarget

export { DESIGN_TARGETS, VIDEO_TARGETS }

/** Every target, images first, in id order. */
export const TARGETS: readonly Target[] = [
  ...DesignTargetId.options.map((id) => DESIGN_TARGETS[id]),
  ...VideoTargetId.options.map((id) => VIDEO_TARGETS[id]),
]

export const targetOf = (id: TargetId): Target =>
  (DESIGN_TARGETS as Record<string, Target>)[id] ?? (VIDEO_TARGETS as Record<string, Target>)[id]!
