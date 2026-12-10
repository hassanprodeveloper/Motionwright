import type { Element, ElementKind, Mention } from '@shared/elements'
import { pending } from '@shared/assets/pending'

/** Where an `@` mention is being typed: the index of the `@` and the text after it up to the caret. */
export type MentionTrigger = { start: number; query: string }

/**
 * The mention being typed at `caret`, or undefined. Opens on an `@` at the start or after whitespace
 * (so `me@mail.com` does not open); the query runs from the `@` to the caret and may not contain a
 * line break or two spaces in a row; at most ELEMENT_NAME_MAX characters.
 */
export const findMentionTrigger = (text: string, caret: number): MentionTrigger | undefined =>
  pending('findMentionTrigger', text, caret)

/**
 * Replaces `@<query>` with `@<name> ` (one trailing space) and returns the new text and caret, which
 * sits right after that space. Text after the caret is kept.
 */
export const applyMention = (
  text: string,
  caret: number,
  trigger: MentionTrigger,
  element: Pick<Element, 'name'>,
): { text: string; caret: number } => pending('applyMention', text, caret, trigger, element)

/** Adds a picked mention for the message: the same element once, at most MAX_MENTIONS_PER_MESSAGE. */
export const addMention = (picked: readonly Mention[], mention: Mention): Mention[] =>
  pending('addMention', picked, mention)

/** Drops mentions whose `@Name` is no longer in the text (the user deleted it). */
export const keepMentionsInText = (picked: readonly Mention[], text: string): Mention[] =>
  pending('keepMentionsInText', picked, text)

/** Astryx icon name per kind, shown in the picker and the library. */
export const KIND_ICON: Record<ElementKind, string> = {
  image: 'image',
  logo: 'sparkles',
  font: 'type',
  voice: 'mic',
  music: 'music',
  video: 'film',
}
