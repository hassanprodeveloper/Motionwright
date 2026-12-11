import type { ChatBlock } from '@shared/chat-blocks'
import type { SessionStatus } from '@shared/sessions'

export type TurnOutcome = 'done' | 'stopped' | 'failed'

/** A questions card waiting for answers, or a plan waiting for a decision. */
export const hasOpenCard = (blocks: readonly ChatBlock[]): boolean =>
  blocks.some(
    (b) =>
      (b.type === 'questions' && !b.answers?.length && !b.superseded) ||
      (b.type === 'plan' && !b.decision),
  )

/**
 * The session status after a turn (spec 047 AC-19..AC-21, AC-23, AC-36): `stopped` → idle (unread false);
 * `failed` → failed + unread; `done` → needs-you + unread when the chat has an open card (a `questions` block
 * without answers and not superseded, or a `plan` block without a decision); else `working` (unread false)
 * while `waitingOn` jobs are pending; else done + unread.
 */
export const endStatus = (
  outcome: TurnOutcome,
  blocks: readonly ChatBlock[],
  waitingOn: number,
): { status: SessionStatus; unread: boolean } => {
  if (outcome === 'stopped') return { status: 'idle', unread: false }
  if (outcome === 'failed') return { status: 'failed', unread: true }
  if (hasOpenCard(blocks)) return { status: 'needs-you', unread: true }
  if (waitingOn > 0) return { status: 'working', unread: false }
  return { status: 'done', unread: true }
}
