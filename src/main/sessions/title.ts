import { notImplemented } from '../harness/not-implemented'

/** Longest title made from a first message, before the ellipsis (spec 050 AC-3). */
export const AUTO_TITLE_MAX = 60

/**
 * Title for a session started with `text`: first non-empty line, whitespace collapsed, cut at a word
 * boundary to AUTO_TITLE_MAX characters plus "…". Empty text gives NEW_SESSION_TITLE.
 */
export function titleFromMessage(text: string): string {
  return notImplemented(`titleFromMessage(${text.length})`)
}
