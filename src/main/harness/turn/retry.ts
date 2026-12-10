import type { ChatLog } from '../ports'
import type { Batch } from './batch-prompt'
import type { InboxItem } from './inbox'

/** `retry` rejects with these plain messages (spec 047 AC-35). */
export const NOTHING_TO_RETRY = 'Nothing to retry: the last turn did not fail.'
export const TURN_RUNNING = 'A turn is already running in this chat.'

type RetryDeps = {
  chat: Pick<ChatLog, 'read'>
  isBusy: (sessionId: string) => boolean
  /** The last batch the session delivered in this app run. */
  lastBatch: (sessionId: string) => InboxItem[] | undefined
  start: (sessionId: string, batch: Batch) => void
}

/**
 * `TurnRunner.retry` (spec 047 AC-35, AC-39): only after a failed turn (the chat's last `turn` block) and
 * never while a turn runs. Runs the last delivered batch again as a retry batch (no new user block, same
 * engine session); after a restart it falls back to the chat's last user message.
 */
export const createRetry =
  (deps: RetryDeps) =>
  async (sessionId: string): Promise<void> => {
    if (deps.isBusy(sessionId)) throw new Error(TURN_RUNNING)
    const { blocks } = await deps.chat.read(sessionId)
    const lastTurn = blocks.findLast((b) => b.type === 'turn')
    if (lastTurn?.type !== 'turn' || lastTurn.state !== 'failed') throw new Error(NOTHING_TO_RETRY)
    const lastUser = blocks.findLast((b) => b.type === 'text' && b.role === 'user')
    const items: InboxItem[] | undefined =
      deps.lastBatch(sessionId) ??
      (lastUser?.type === 'text'
        ? [
            {
              id: lastUser.id,
              at: lastUser.at ?? 0,
              mode: 'queue',
              source: 'user',
              text: lastUser.text,
              ...(lastUser.mentions?.length ? { mentions: lastUser.mentions } : {}),
            },
          ]
        : undefined)
    if (!items?.length) throw new Error(NOTHING_TO_RETRY)
    if (deps.isBusy(sessionId)) throw new Error(TURN_RUNNING)
    deps.start(sessionId, { items, retry: true })
  }
