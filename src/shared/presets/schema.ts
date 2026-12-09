import { z } from 'zod'

export const Kind = z.enum(['video', 'image', 'slider', 'pdf'])
export type Kind = z.infer<typeof Kind>

export const DESTINATION_IDS = [
  'youtube-video',
  'youtube-short',
  'instagram-reel',
  'ad',
  'poster',
  'instagram-post',
  'linkedin-post',
  'instagram-carousel',
  'linkedin-document',
] as const
export const DestinationId = z.enum(DESTINATION_IDS)
export type DestinationId = z.infer<typeof DestinationId>

export const Canvas = z.object({
  width: z.number().int().positive(),
  height: z.number().int().positive(),
})
export type Canvas = z.infer<typeof Canvas>

/** `documented` needs an official https page and the day it was read; everything else is `unverified` (spec 013). */
export const LimitStatus = z.enum(['documented', 'unverified'])
export type LimitStatus = z.infer<typeof LimitStatus>

export const Limit = z
  .object({
    field: z.string().min(1),
    value: z.string().min(1),
    status: LimitStatus,
    source: z.string().nullable(),
    checkedAt: z.string().nullable(),
  })
  .refine((l) => l.status !== 'documented' || (l.source?.startsWith('https://') ?? false), {
    message: 'A documented limit needs an https source',
    path: ['source'],
  })
  .refine((l) => l.status !== 'documented' || (l.checkedAt ?? '') !== '', {
    message: 'A documented limit needs the date it was checked',
    path: ['checkedAt'],
  })
export type Limit = z.infer<typeof Limit>

const inset = z.number().min(0).max(0.4)
export const SafeArea = z.object({
  top: inset,
  right: inset,
  bottom: inset,
  left: inset,
  status: LimitStatus,
})
export type SafeArea = z.infer<typeof SafeArea>

/** `max` is what the platform allows (information); `appMax` is what the app builds. */
const Range = z
  .object({
    min: z.number().nonnegative(),
    max: z.number().positive(),
    appMax: z.number().positive(),
    /** Whether `max` is on an official page or an app default. */
    maxStatus: LimitStatus.default('documented'),
  })
  .refine((r) => r.appMax <= r.max && r.min <= r.appMax, {
    message: 'appMax must lie between min and the platform maximum',
  })

export const Question = z
  .object({
    id: z.string().min(1),
    label: z.string().min(1),
    kind: z.enum(['text', 'select', 'number', 'toggle']),
    options: z.array(z.object({ value: z.string(), label: z.string() })).optional(),
  })
  .refine((q) => q.kind !== 'select' || (q.options?.length ?? 0) > 0, {
    message: 'A select question needs options',
    path: ['options'],
  })
export type Question = z.infer<typeof Question>

export const DestinationPreset = z.object({
  id: DestinationId,
  label: z.string().min(1),
  kind: Kind,
  canvas: Canvas,
  ratio: z.string().min(1),
  formats: z.object({ deliverable: z.string().min(1), previewMime: z.string().optional() }),
  /** Seconds; videos only. */
  duration: Range.optional(),
  /** Slides or pages; sliders and PDF posts only. */
  count: Range.optional(),
  fps: z.number().int().positive().optional(),
  maxBytes: z.number().int().positive().optional(),
  safeArea: SafeArea,
  limits: z.array(Limit),
  questions: z.array(Question),
  /** Plain notes shown with the destination (for example format caveats). */
  notes: z.array(z.string()).default([]),
})
export type DestinationPreset = z.infer<typeof DestinationPreset>
