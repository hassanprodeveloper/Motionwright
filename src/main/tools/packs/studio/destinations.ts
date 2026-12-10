import { z } from 'zod'
import { ToolManifest } from '@shared/tools/manifest'
import { notImplemented } from '../../../harness/not-implemented'
import { defineTool } from '../../types'
import { Platform } from './platform-rules'
import type { PlatformRules } from './platform-rules'
import { TargetId } from './targets'
import type { Target } from './targets'

/** No `id`: one line per destination (optionally of one media or platform). With `id`: the full preset. */
export const DestinationPresetsInput = z.object({
  id: TargetId.optional(),
  media: z.enum(['still', 'video']).optional(),
  platform: Platform.optional(),
})
export type DestinationPresetsInput = z.infer<typeof DestinationPresetsInput>

/** `youtube-short: YouTube Short, video 1080x1920 (9:16), up to 60 s, app default` (from design-targets; `verified` false → app default). */
export const destinationLine = (t: Target): string => notImplemented(`destinationLine(${t.id})`)

/**
 * Canvas, ratio, length or page count, byte limit (`<n> MB`), safe area and keep-outs from `targetOf` (W5; `verified: false` → "app default"), then the
 * deliverable, each platform limit marked documented (source, date) or app default, and notes (`PLATFORM_RULES`).
 */
export const destinationDetail = (t: Target, rules: PlatformRules): string =>
  notImplemented(`destinationDetail(${t.id}, ${rules.platform})`)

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
  run: async () => notImplemented('studio_destination_presets'),
})
