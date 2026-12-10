import { z } from 'zod'
import { DestinationId, DestinationKind } from '@shared/studio-destinations'
import type { Destination } from '@shared/studio-destinations'
import { ToolManifest } from '@shared/tools/manifest'
import { notImplemented } from '../../../harness/not-implemented'
import { defineTool } from '../../types'

/** No `id`: one line per destination (optionally of one kind or platform). With `id`: the full preset. */
export const DestinationPresetsInput = z.object({
  id: DestinationId.optional(),
  kind: DestinationKind.optional(),
  platform: z.enum(['youtube', 'instagram', 'tiktok', 'linkedin', 'ads']).optional(),
})
export type DestinationPresetsInput = z.infer<typeof DestinationPresetsInput>

/** `youtube-short: YouTube Short, video 1080x1920 (9:16), up to 180 s` */
export const destinationLine = (d: Destination): string =>
  notImplemented(`destinationLine(${d.id})`)

/** Canvas, ratio, deliverable, length/count, fps, safe area, then each limit as documented (source, date) or app default. */
export const destinationDetail = (d: Destination): string =>
  notImplemented(`destinationDetail(${d.id})`)

export const destinationPresetsManifest = ToolManifest.parse({
  name: 'studio_destination_presets',
  pack: 'studio',
  version: '1.0.0',
  label: 'Looking up destination sizes',
  summary:
    'Destination presets: canvas size, ratio, length and safe area for YouTube, Shorts, Reels, TikTok, Instagram, LinkedIn, ads.',
  description:
    'Lists the destination presets, or returns one in full: canvas, aspect ratio, deliverable format, maximum length or page count, frame rate, safe area, and each platform limit marked documented (official page and date) or app default. State only documented limits as platform rules. Pass the id to creative tools and to studio_update_brief.',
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
    'tiktok',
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
    'I need a TikTok version too',
  ],
  risk: 'local',
})

export const destinationPresets = defineTool({
  manifest: destinationPresetsManifest,
  input: DestinationPresetsInput,
  run: async () => notImplemented('studio_destination_presets'),
})
