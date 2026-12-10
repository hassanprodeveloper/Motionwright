import type { ChatBlock } from '@shared/chat-blocks'
import type { SessionStatus } from '@shared/sessions'
import { notImplemented } from '../not-implemented'

export type TurnOutcome = 'done' | 'stopped' | 'failed'

/**
 * The session status after a turn (spec 047 AC-19..AC-21, AC-23, AC-36): `stopped` → idle (unread false);
 * `failed` → failed + unread; `done` → needs-you + unread when the chat has an open card (a `questions` block
 * without answers and not superseded, or a `plan` block without a decision); else `working` (unread false)
 * while `waitingOn` jobs are pending; else done + unread.
 */
export const endStatus: (
  outcome: TurnOutcome,
  blocks: readonly ChatBlock[],
  waitingOn: number,
) => { status: SessionStatus; unread: boolean } =
  () => notImplemented('endStatus')
