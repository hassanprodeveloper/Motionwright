import { z } from 'zod'

/**
 * Platform rules per destination (spec 052): limits with their official source, and notes. Sizes and safe
 * areas are not here; they live in `@shared/design-targets` (W5). Carried over from spec 013 presets.
 */
export const Platform = z.enum(['youtube', 'instagram', 'tiktok', 'linkedin', 'ads', 'print'])
export type Platform = z.infer<typeof Platform>

/** `documented` needs an official https page and the day it was read; anything else is `unverified`. */
export const PlatformLimit = z
  .object({
    field: z.string().min(1),
    value: z.string().min(1),
    status: z.enum(['documented', 'unverified']),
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
export type PlatformLimit = z.infer<typeof PlatformLimit>

export const PlatformRules = z.object({
  platform: Platform,
  deliverable: z.string().min(1),
  maxBytes: z.number().int().positive().optional(),
  limits: z.array(PlatformLimit),
  notes: z.array(z.string().min(1)),
})
export type PlatformRules = z.infer<typeof PlatformRules>

export const SOURCES = {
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

/** The day the documented pages were read (spec 013). */
export const LIMITS_CHECKED = '2026-12-09'

export const documented = (field: string, value: string, source: string): PlatformLimit => ({
  field,
  value,
  status: 'documented',
  source,
  checkedAt: LIMITS_CHECKED,
})

/** A value the app chose because no official page was read for it. Never stated as a platform rule. */
export const appDefault = (field: string, value: string): PlatformLimit => ({
  field,
  value,
  status: 'unverified',
  source: null,
  checkedAt: null,
})
