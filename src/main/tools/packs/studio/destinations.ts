import { z } from 'zod'
import { ToolManifest } from '@shared/tools/manifest'
import { defineTool } from '../../types'
import { Platform } from './platform-rules'
import type { PlatformRules } from './platform-rules'
import { PLATFORM_RULES } from './platform-rules-data'
import { TARGETS, TargetId, targetOf } from './targets'
import type { Target } from './targets'

/** No `id`: one line per destination (optionally of one media or platform). With `id`: the full preset. */
export const DestinationPresetsInput = z.object({
  id: TargetId.optional(),
  media: z.enum(['still', 'video']).optional(),
  platform: Platform.optional(),
})
export type DestinationPresetsInput = z.infer<typeof DestinationPresetsInput>

/** `youtube-short: YouTube Short, video 1080x1920 (9:16), up to 60 s, app default` (from design-targets; `verified` false → app default). */
export const destinationLine = (t: Target): string => {
  const size = `${t.canvas.width}x${t.canvas.height}`
  const extent = t.media === 'video' ? `up to ${t.maxSeconds} s` : `up to ${t.maxPages} page(s)`
  const origin = t.verified ? 'documented' : 'app default'
  return `${t.id}: ${t.label}, ${t.media} ${size} (${ratio(t)}), ${extent}, ${origin}`
}

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b))
const ratio = (t: Target): string => {
  const g = gcd(t.canvas.width, t.canvas.height)
  return `${t.canvas.width / g}:${t.canvas.height / g}`
}
const pct = (n: number): string => `${Math.round(n * 100)}%`

/**
 * Canvas, ratio, length or page count, byte limit (`<n> MB`), safe area and keep-outs from `targetOf` (W5; `verified: false` → "app default"), then the
 * deliverable, each platform limit marked documented (source, date) or app default, and notes (`PLATFORM_RULES`).
 */
export const destinationDetail = (t: Target, rules: PlatformRules): string => {
  const origin = t.verified ? 'documented' : 'app default'
  const lines = [
    `${t.id}: ${t.label} (${rules.platform})`,
    `Canvas: ${t.canvas.width}x${t.canvas.height} (${ratio(t)}), ${origin}`,
    `Deliverable: ${rules.deliverable}`,
  ]
  if (t.media === 'video') lines.push(`Length: up to ${t.maxSeconds} s at ${t.fps} fps (${origin})`)
  else lines.push(`Pages: up to ${t.maxPages}; formats ${t.formats.join(', ')}`)
  if (t.maxBytes) lines.push(`Size limit: ${t.maxBytes / 1_000_000} MB (${origin})`)
  const s = t.safe
  lines.push(
    `Safe area (app default): keep text and logos inside; insets top ${pct(s.top)}, right ${pct(s.right)}, bottom ${pct(s.bottom)}, left ${pct(s.left)}`,
  )
  for (const k of t.keepOut)
    lines.push(
      `Keep out: ${k.label} (x ${pct(k.x)}, y ${pct(k.y)}, ${pct(k.w)} wide, ${pct(k.h)} high)`,
    )
  for (const l of rules.limits)
    lines.push(
      l.status === 'documented'
        ? `Limit, documented: ${l.field}: ${l.value} (${l.source}, checked ${l.checkedAt})`
        : `Limit, app default: ${l.field}: ${l.value}`,
    )
  for (const n of rules.notes) lines.push(`Note: ${n}`)
  return lines.join('\n')
}

export const destinationPresetsManifest = ToolManifest.parse({
  name: 'studio_destination_presets',
  pack: 'studio',
  version: '1.0.0',
  label: 'Looking up destination sizes',
  summary:
    'Destination presets: canvas size, ratio, length and safe area for YouTube, Shorts, Reels, Instagram, LinkedIn, posters, ads.',
  description:
    'Lists the destination presets, or returns one in full: canvas, aspect ratio, deliverable format, maximum length or page count, frame rate, safe area, and each platform limit marked documented (official page and date) or app default. State only documented limits as platform rules. Sizes come from the shared design targets; pass the id to creative tools and to studio_update_brief.',
  keywords: [
    'destination',
    'preset',
    'size',
    'aspect',
    'ratio',
    'format',
    'youtube',
    'shorts',
    'reels',
    'instagram',
    'story',
    'linkedin',
    'thumbnail',
    'ad',
    'safe area',
    'dimensions',
  ],
  examples: [
    'what size is a YouTube thumbnail?',
    'make it for Instagram Reels',
    'how long can a Short be?',
    'I need a square ad version too',
  ],
  risk: 'local',
})

export const destinationPresets = defineTool({
  manifest: destinationPresetsManifest,
  input: DestinationPresetsInput,
  run: async ({ id, media, platform }) => {
    if (id)
      return {
        status: 'ok',
        summary: destinationDetail(targetOf(id), PLATFORM_RULES[id]),
        handles: [],
      }
    const list = TARGETS.filter(
      (t) =>
        (!media || t.media === media) && (!platform || PLATFORM_RULES[t.id].platform === platform),
    )
    if (list.length === 0)
      return {
        status: 'error',
        error: 'No destination matches.',
        fix: 'Remove the media or platform filter.',
      }
    return { status: 'ok', summary: list.map(destinationLine).join('\n'), handles: [] }
  },
})
