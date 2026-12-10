import { ELEMENT_NAME_MAX } from '@shared/elements'

/** Why a new element name is not allowed, or undefined. */
export const elementNameProblem = (name: string): string | undefined => {
  const n = name.trim()
  if (!n) return 'Give it a name.'
  return n.length > ELEMENT_NAME_MAX
    ? `Use ${String(ELEMENT_NAME_MAX)} characters or fewer.`
    : undefined
}

/** Tags typed as "a, b, c": trimmed, no blanks, no repeats. */
export const parseTags = (text: string): string[] => [
  ...new Set(
    text
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean),
  ),
]

/** Why typed tags are not allowed (ElementTags: at most 10, 30 characters each), or undefined. */
export const tagsProblem = (text: string): string | undefined => {
  const tags = parseTags(text)
  if (tags.length > 10) return 'Use 10 tags or fewer.'
  return tags.some((t) => t.length > 30) ? 'Keep each tag to 30 characters or fewer.' : undefined
}
