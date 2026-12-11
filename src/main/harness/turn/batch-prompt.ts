import type { ModelImage } from '../../engine/port'
import type { InboxItem } from './inbox'
import type { TurnDeps } from './types'

/** Prefix of a message that interrupts a running turn (kept from spec 024). */
export const STEER_NOTE =
  '[The user sent this message while you were working. It replaces your current step; keep what you already did and follow the message.]'

/** First line of a retried turn's prompt, so a duplicate delivery reads sensibly (spec 047 AC-35). */
export const RETRY_NOTE = '(Retrying the last message after an error.)'

/** What one turn delivers: everything that waited, or the last user message again (retry). */
export type Batch = { items: InboxItem[]; retry?: boolean }

/**
 * The engine prompt of a batch (spec 047 AC-26, AC-27, AC-29, AC-34, AC-35): harness prompts as they are,
 * then the user messages resolved by W7 (`resolveInput`: images + mention references). An interrupting
 * batch starts with `STEER_NOTE`, a retried one with `RETRY_NOTE`. Throws the resolver's plain reason.
 */
export async function batchPrompt(
  deps: Pick<TurnDeps, 'resolveInput'>,
  sessionId: string,
  batch: Batch,
): Promise<{ text: string; images: ModelImage[] }> {
  const users = batch.items.filter((i) => i.source === 'user')
  const harness = batch.items.filter((i) => i.source === 'harness').map((i) => i.text)
  let userText = ''
  let images: ModelImage[] = []
  if (users.length > 0) {
    const imageIds = users.flatMap((u) => u.imageIds ?? [])
    const mentions = users.flatMap((u) => u.mentions ?? [])
    const resolved = await deps.resolveInput(sessionId, {
      text: users.map((u) => u.text).join('\n\n'),
      ...(imageIds.length > 0 ? { imageIds } : {}),
      ...(mentions.length > 0 ? { mentions } : {}),
    })
    userText = resolved.text
    images = resolved.images
  }
  const text = [...harness, userText].filter(Boolean).join('\n\n')
  if (batch.retry) return { text: `${RETRY_NOTE}\n${text}`, images }
  if (users.some((u) => u.mode === 'interrupt')) return { text: `${STEER_NOTE}\n${text}`, images }
  return { text, images }
}
