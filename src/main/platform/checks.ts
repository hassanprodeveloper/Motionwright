import type { ChapterInput, Issue } from '@shared/platform'

const LIMITS_PAGE = 'https://support.google.com/youtube/answer/57407'
const CHAPTERS_PAGE = 'https://support.google.com/youtube/answer/9884579'
export const TITLE_MAX = 100
export const DESCRIPTION_MAX = 5000
const MIN_CHAPTERS = 3
const MIN_CHAPTER_SECONDS = 10

const issue = (field: Issue['field'], message: string, source: string): Issue => ({
  field,
  severity: 'error',
  message,
  source,
})

/** YouTube's title limit (official help page). */
export function checkTitle(title: string): Issue[] {
  if (!title.trim()) return [issue('title', 'The title is empty.', LIMITS_PAGE)]
  return title.length > TITLE_MAX
    ? [
        issue(
          'title',
          `The title is ${title.length} characters; YouTube allows at most ${TITLE_MAX}.`,
          LIMITS_PAGE,
        ),
      ]
    : []
}

/** YouTube's description limit (official help page). */
export function checkDescription(description: string): Issue[] {
  return description.length > DESCRIPTION_MAX
    ? [
        issue(
          'description',
          `The description is ${description.length} characters; YouTube allows at most ${DESCRIPTION_MAX}.`,
          LIMITS_PAGE,
        ),
      ]
    : []
}

/** "m:ss" or "h:mm:ss" to seconds; undefined when it is not a timestamp. */
export function parseTimestamp(text: string): number | undefined {
  const m = /^(?:(\d+):)?(\d{1,2}):(\d{2})$/.exec(text.trim())
  if (!m) return undefined
  const [h, min, s] = [Number(m[1] ?? 0), Number(m[2]), Number(m[3])]
  return min > 59 || s > 59 ? undefined : h * 3600 + min * 60 + s
}

/** Manual chapter rules from the official Video Chapters page. `videoSeconds` lets the last chapter be checked. */
export function checkChapters(chapters: readonly ChapterInput[], videoSeconds?: number): Issue[] {
  const bad = (message: string): Issue[] => [issue('chapters', message, CHAPTERS_PAGE)]
  const times: number[] = []
  for (const c of chapters) {
    const t = parseTimestamp(c.time)
    if (t === undefined) return bad(`"${c.time}" is not a timestamp (use m:ss or h:mm:ss).`)
    times.push(t)
  }
  if (times.length < MIN_CHAPTERS)
    return bad(`Chapters need at least three timestamps; there are ${times.length}.`)
  if (times[0] !== 0) return bad('The first chapter must start at 00:00.')
  if (times.some((t, i) => i > 0 && t <= (times[i - 1] ?? 0)))
    return bad('Chapter timestamps must be in ascending order.')
  const ends = [...times.slice(1), videoSeconds]
  const short = times.findIndex((t, i) => {
    const end = ends[i]
    return end !== undefined && end - t < MIN_CHAPTER_SECONDS
  })
  return short >= 0
    ? bad(
        `Chapter ${short + 1} is shorter than 10 seconds; each chapter must be at least 10 seconds.`,
      )
    : []
}

/** Runs every check the input has a field for. */
export function checkMetadata(input: {
  title?: string
  description?: string
  chapters?: readonly ChapterInput[]
  videoSeconds?: number
}): Issue[] {
  return [
    ...(input.title !== undefined ? checkTitle(input.title) : []),
    ...(input.description !== undefined ? checkDescription(input.description) : []),
    ...(input.chapters ? checkChapters(input.chapters, input.videoSeconds) : []),
  ]
}
