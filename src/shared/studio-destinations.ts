import { z } from 'zod'

/**
 * Destination presets of the studio pack (spec 052). Where an output is going decides its canvas, length
 * and safe area. Shared so creative packs (W5) and outputs (W7, `Output.destination`) use the same ids.
 * Replaces `src/shared/presets/**` once W5 has moved over.
 */

export const DESTINATION_IDS = [
  'youtube-video',
  'youtube-short',
  'youtube-thumbnail',
  'instagram-reel',
  'instagram-post',
  'instagram-story',
  'instagram-carousel',
  'tiktok-video',
  'linkedin-post',
  'linkedin-document',
  'ad-landscape',
  'ad-square',
] as const
export const DestinationId = z.enum(DESTINATION_IDS)
export type DestinationId = z.infer<typeof DestinationId>

/** What a destination is made as; matches the creative pack that builds it. */
export const DestinationKind = z.enum(['video', 'image', 'carousel', 'pdf'])
export type DestinationKind = z.infer<typeof DestinationKind>

/** `documented` needs an official https page and the day it was read; anything else is `unverified`. */
export const LimitStatus = z.enum(['documented', 'unverified'])
export type LimitStatus = z.infer<typeof LimitStatus>

export const DestinationLimit = z
  .object({
    field: z.string().min(1),
    value: z.string().min(1),
    status: LimitStatus,
    source: z.string().nullable(),
    checkedAt: z.iso.date().nullable(),
  })
  .refine((l) => l.status !== 'documented' || (l.source?.startsWith('https://') ?? false), {
    message: 'A documented limit needs an https source.',
    path: ['source'],
  })
  .refine((l) => l.status !== 'documented' || l.checkedAt !== null, {
    message: 'A documented limit needs the day it was checked.',
    path: ['checkedAt'],
  })
export type DestinationLimit = z.infer<typeof DestinationLimit>

const inset = z.number().min(0).max(0.4)
/** Fractions of the canvas to keep text and logos out of. */
export const SafeArea = z.object({
  top: inset,
  right: inset,
  bottom: inset,
  left: inset,
  status: LimitStatus,
})
export type SafeArea = z.infer<typeof SafeArea>

export const Destination = z.object({
  id: DestinationId,
  label: z.string().min(1).max(40),
  platform: z.enum(['youtube', 'instagram', 'tiktok', 'linkedin', 'ads']),
  kind: DestinationKind,
  canvas: z.object({ width: z.number().int().positive(), height: z.number().int().positive() }),
  ratio: z.string().regex(/^\d+(\.\d+)?:\d+$/),
  deliverable: z.string().min(1),
  /** Seconds the app builds at most (videos only). */
  maxSeconds: z.number().positive().optional(),
  fps: z.number().int().positive().optional(),
  /** Slides or pages the app builds at most (carousel, pdf). */
  maxCount: z.number().int().positive().optional(),
  maxBytes: z.number().int().positive().optional(),
  safeArea: SafeArea,
  limits: z.array(DestinationLimit),
  notes: z.array(z.string().min(1)).default([]),
})
export type Destination = z.infer<typeof Destination>

/** Official pages; a limit is `documented` only when it was read on one of these. */
export const DESTINATION_SOURCES = {
  ytShort: 'https://support.google.com/youtube/answer/10059070',
  ytUpload: 'https://support.google.com/youtube/answer/1722171',
  ytLength: 'https://support.google.com/youtube/answer/71673',
  ytThumbnail: 'https://support.google.com/youtube/answer/72431',
  igMedia:
    'https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/ig-user/media',
  igPublishing:
    'https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/content-publishing',
  liDocument: 'https://www.linkedin.com/help/linkedin/answer/97459',
  liImageAds:
    'https://business.linkedin.com/advertise/ads/sponsored-content/single-image-ads/specs',
} as const

/** The day the documented pages were read (carried over from spec 013). */
export const LIMITS_CHECKED = '2026-12-09'

export const documented = (field: string, value: string, source: string): DestinationLimit => ({
  field,
  value,
  status: 'documented',
  source,
  checkedAt: LIMITS_CHECKED,
})

/** A value the app chose because no official page was read for it. Never stated as a platform rule. */
export const appDefault = (field: string, value: string): DestinationLimit => ({
  field,
  value,
  status: 'unverified',
  source: null,
  checkedAt: null,
})

/** Tall video (Shorts, Reels, Stories, TikTok): the app's own buttons and captions cover the rest. */
export const VERTICAL_SAFE: SafeArea = {
  top: 0.12,
  right: 0.06,
  bottom: 0.2,
  left: 0.06,
  status: 'unverified',
}
/** Posts, thumbnails, pages and landscape video: an even margin. */
export const EVEN_SAFE: SafeArea = {
  top: 0.05,
  right: 0.05,
  bottom: 0.05,
  left: 0.05,
  status: 'unverified',
}
