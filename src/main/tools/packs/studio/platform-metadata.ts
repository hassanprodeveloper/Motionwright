import { z } from 'zod'
import { ToolManifest } from '@shared/tools/manifest'
import { defineTool } from '../../types'
import { Chapter, checkYoutubeMetadata } from './youtube-rules'

export const CheckPlatformMetadataInput = z
  .object({
    platform: z.literal('youtube').default('youtube'),
    title: z.string().max(1000).optional(),
    description: z.string().max(20000).optional(),
    chapters: z.array(Chapter).max(100).optional(),
    videoSeconds: z.number().positive().optional(),
  })
  .refine((v) => v.title !== undefined || v.description !== undefined || v.chapters !== undefined, {
    message: 'Give a title, a description or chapters to check.',
  })
export type CheckPlatformMetadataInput = z.infer<typeof CheckPlatformMetadataInput>

export const checkPlatformMetadataManifest = ToolManifest.parse({
  name: 'studio_check_platform_metadata',
  pack: 'studio',
  version: '1.0.0',
  label: 'Checking YouTube title and chapters',
  summary:
    'Check YouTube title, description and chapter timestamps against the official limits before upload.',
  description:
    'Checks upload text against YouTube rules from the official help pages: title 1-100 characters, description at most 5000, chapters at least three, first at 0:00, ascending, each at least 10 seconds. Returns each problem with the page it comes from, or says the text passes. Use after writing a title, description or chapter list.',
  keywords: [
    'youtube',
    'title',
    'description',
    'chapters',
    'timestamps',
    'metadata',
    'upload',
    'check',
    'limit',
  ],
  examples: [
    'write a YouTube description with chapters',
    'is my title too long for YouTube?',
    'check these timestamps before I upload',
  ],
  risk: 'local',
})

export const checkPlatformMetadata = defineTool({
  manifest: checkPlatformMetadataManifest,
  input: CheckPlatformMetadataInput,
  run: async ({ title, description, chapters, videoSeconds }) => {
    const issues = checkYoutubeMetadata({ title, description, chapters, videoSeconds })
    const summary =
      issues.length === 0
        ? 'The YouTube text passes every check.'
        : issues.map((i) => `${i.field}: ${i.message} (${i.source})`).join('\n')
    return { status: 'ok', summary, handles: [] }
  },
})
