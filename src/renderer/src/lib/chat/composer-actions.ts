import { ATTACH_LIMITS, type AttachBatch } from '@shared/attachments'
import type { Element } from '@shared/elements'
import { addMention, toMention } from '../mentions/mention-view'
import type { ComposerDraft } from './composer'

/** AC-5: the draft after a file pick: new attachment ids join it (never past the per-message limit). */
export function withPicked(
  draft: ComposerDraft,
  batch: AttachBatch,
): { draft: ComposerDraft; problem?: string } {
  const room = Math.max(0, ATTACH_LIMITS.maxCount - draft.attachmentIds.length)
  const added = batch.added.slice(0, room)
  const first = batch.rejected[0]
  const problem = first
    ? `${first.name}: ${first.reason}`
    : added.length < batch.added.length
      ? `Only ${String(ATTACH_LIMITS.maxCount)} images fit in one message.`
      : undefined
  return {
    draft: { ...draft, attachmentIds: [...draft.attachmentIds, ...added.map((a) => a.id)] },
    ...(problem ? { problem } : {}),
  }
}

/** AC-5: the draft after choosing an element from the mention button: "@name " in the text and the mention kept. */
export function withMention(draft: ComposerDraft, element: Element): ComposerDraft {
  const gap = draft.text === '' || /\s$/.test(draft.text) ? '' : ' '
  return {
    ...draft,
    text: `${draft.text}${gap}@${element.name} `,
    mentions: addMention(draft.mentions, toMention(element)),
  }
}
