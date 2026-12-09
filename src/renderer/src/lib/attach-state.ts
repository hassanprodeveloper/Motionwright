import { ATTACH_LIMITS } from '@shared/attachments'
import type { AttachBatch, AttachmentRef } from '@shared/attachments'

export type AttachState = { items: AttachmentRef[]; problems: string[] }
export const emptyAttach: AttachState = { items: [], problems: [] }

/** Adds what main accepted, keeps every refusal as a message, and never exceeds the count limit. */
export function mergeBatch(
  state: AttachState,
  batch: AttachBatch,
  extra: string[] = [],
): AttachState {
  const room = Math.max(0, ATTACH_LIMITS.maxCount - state.items.length)
  const items = [...state.items, ...batch.added.slice(0, room)]
  const overflow = batch.added
    .slice(room)
    .map(
      (a) =>
        `${a.name} was not added: at most ${String(ATTACH_LIMITS.maxCount)} images per message.`,
    )
  return {
    items,
    problems: [...extra, ...batch.rejected.map((r) => r.reason), ...overflow],
  }
}

/** Takes one image out of the strip. */
export const withoutItem = (state: AttachState, id: string): AttachState => ({
  items: state.items.filter((a) => a.id !== id),
  problems: [],
})
