import { z } from 'zod'
import { notImplemented } from '../../../harness/not-implemented'

/** Official pages the YouTube rules come from; every issue cites one. */
export const YT_LIMITS_PAGE = 'https://support.google.com/youtube/answer/57407'
export const YT_CHAPTERS_PAGE = 'https://support.google.com/youtube/answer/9884579'
export const YT_TITLE_MAX = 100
export const YT_DESCRIPTION_MAX = 5000
export const YT_MIN_CHAPTERS = 3
export const YT_MIN_CHAPTER_SECONDS = 10

export const MetadataIssue = z.object({
  field: z.enum(['title', 'description', 'chapters']),
  severity: z.enum(['error', 'warning']),
  message: z.string().min(1),
  source: z.url(),
})
export type MetadataIssue = z.infer<typeof MetadataIssue>

export const Chapter = z.object({
  time: z.string().trim().min(1).max(12),
  title: z.string().max(100),
})
export type Chapter = z.infer<typeof Chapter>

/** "m:ss" or "h:mm:ss" to seconds; undefined when it is not a timestamp (minutes and seconds ≤ 59). */
export const parseTimestamp = (text: string): number | undefined =>
  notImplemented(`parseTimestamp(${text})`)

/**
 * YouTube rules (carried over from spec 017): title 1-100 characters, description ≤ 5000, chapters ≥ 3,
 * first at 0:00, ascending, each ≥ 10 s (the last one too when `videoSeconds` is given).
 */
export const checkYoutubeMetadata = (input: {
  title?: string | undefined
  description?: string | undefined
  chapters?: readonly Chapter[] | undefined
  videoSeconds?: number | undefined
}): MetadataIssue[] => notImplemented(`checkYoutubeMetadata(${Object.keys(input).join(',')})`)
