import type { Batch } from './batch-prompt'
import type { InboxItem } from './inbox'
import type { TurnDeps } from './types'

/** Records what the batch delivers: user `text` blocks and harness `note` blocks (not for a retry). */
export async function recordBatch(
  deps: Pick<TurnDeps, 'chat' | 'now' | 'resetVerifyBudgets' | 'sessionDir'>,
  sessionId: string,
  batch: Batch,
): Promise<void> {
  if (batch.retry) return
  if (batch.items.some((i) => i.source === 'user'))
    await deps.resetVerifyBudgets(deps.sessionDir(sessionId))
  for (const i of batch.items) await deps.chat.add(sessionId, blockOf(i, deps.now()))
}
const blockOf = (i: InboxItem, at: number) =>
  i.source === 'user'
    ? ({
        type: 'text',
        at,
        id: i.id,
        role: 'user',
        text: i.text,
        ...(i.mentions?.length ? { mentions: i.mentions } : {}),
      } as const)
    : ({ type: 'note', at, id: i.id, text: i.note ?? 'Resumed' } as const)
