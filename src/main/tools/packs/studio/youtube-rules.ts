import { z } from 'zod'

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
export const parseTimestamp = (text: string): number | undefined => {
  const m = /^(?:(\d+):)?(\d{1,2}):(\d{2})$/.exec(text.trim())
  if (!m) return undefined
  const [h, min, s] = [Number(m[1] ?? 0), Number(m[2]), Number(m[3])]
  return min > 59 || s > 59 ? undefined : h * 3600 + min * 60 + s
}

const issue = (field: MetadataIssue['field'], message: string, source: string): MetadataIssue => ({
  field,
  severity: 'error',
  message,
  source,
})

const checkChapters = (chapters: readonly Chapter[], videoSeconds?: number): MetadataIssue[] => {
  const bad = (message: string): MetadataIssue[] => [issue('chapters', message, YT_CHAPTERS_PAGE)]
  const times: number[] = []
  for (const c of chapters) {
    const t = parseTimestamp(c.time)
    if (t === undefined) return bad(`"${c.time}" is not a timestamp (use m:ss or h:mm:ss).`)
    times.push(t)
  }
  if (times.length < YT_MIN_CHAPTERS)
    return bad(`Chapters need at least three timestamps; there are ${times.length}.`)
  if (times[0] !== 0) return bad('The first chapter must start at 0:00.')
  if (times.some((t, i) => i > 0 && t <= (times[i - 1] ?? 0)))
    return bad('Chapter timestamps must be in ascending order.')
  const ends = [...times.slice(1), videoSeconds]
  const short = times.findIndex((t, i) => {
    const end = ends[i]
    return end !== undefined && end - t < YT_MIN_CHAPTER_SECONDS
  })
  return short >= 0
    ? bad(
        `Chapter ${short + 1} is shorter than 10 seconds; each chapter must be at least 10 seconds.`,
      )
    : []
}

/**
 * YouTube rules (carried over from spec 017): title 1-100 characters, description ≤ 5000, chapters ≥ 3,
 * first at 0:00, ascending, each ≥ 10 s (the last one too when `videoSeconds` is given).
 */
export const checkYoutubeMetadata = (input: {
  title?: string | undefined
  description?: string | undefined
  chapters?: readonly Chapter[] | undefined
  videoSeconds?: number | undefined
}): MetadataIssue[] => {
  const { title, description, chapters, videoSeconds } = input
  const out: MetadataIssue[] = []
  if (title !== undefined) {
    if (!title.trim()) out.push(issue('title', 'The title is empty.', YT_LIMITS_PAGE))
    else if (title.length > YT_TITLE_MAX)
      out.push(
        issue(
          'title',
          `The title is ${title.length} characters; YouTube allows at most ${YT_TITLE_MAX}.`,
          YT_LIMITS_PAGE,
        ),
      )
  }
  if (description !== undefined && description.length > YT_DESCRIPTION_MAX)
    out.push(
      issue(
        'description',
        `The description is ${description.length} characters; YouTube allows at most ${YT_DESCRIPTION_MAX}.`,
        YT_LIMITS_PAGE,
      ),
    )
  if (chapters) out.push(...checkChapters(chapters, videoSeconds))
  return out
}
