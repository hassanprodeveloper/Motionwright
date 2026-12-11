import { NEW_SESSION_TITLE } from '@shared/sessions'

/** Longest title made from a first message, before the ellipsis (spec 050 AC-3). */
export const AUTO_TITLE_MAX = 60

/**
 * Title for a session started with `text`: first non-empty line, whitespace collapsed, cut at a word
 * boundary to AUTO_TITLE_MAX characters plus "…". Empty text gives NEW_SESSION_TITLE.
 */
export function titleFromMessage(text: string): string {
  const line = text
    .split('\n')
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .find((l) => l.length > 0)
  if (!line) return NEW_SESSION_TITLE
  if (line.length <= AUTO_TITLE_MAX) return line
  const cut = line.slice(0, AUTO_TITLE_MAX + 1)
  const space = cut.lastIndexOf(' ')
  const head = (space > 0 ? cut.slice(0, space) : line.slice(0, AUTO_TITLE_MAX)).trimEnd()
  return `${head}…`
}
