import type { TurnOutcome } from './end-status'
import { endStatus } from './end-status'
import type { SessionWriter } from './session-writer'
import { pendingWaits } from './turn-context'
import type { TurnDeps } from './types'

/**
 * The session status once its last turn ended and nothing waits (spec 047 AC-19..AC-21, AC-23, AC-36):
 * `endStatus` over the fresh chat and the waited-on jobs still pending. A deleted session is left alone.
 */
export async function finishLoop(
  deps: Pick<TurnDeps, 'sessions' | 'chat' | 'jobs' | 'autoRetry'>,
  writer: SessionWriter,
  sessionId: string,
  outcome: TurnOutcome,
): Promise<void> {
  const activity = { kind: 'idle', queued: 0 } as const
  // Waiting to carry on (spec 054): `auto-retry` already wrote the working status.
  if (outcome === 'failed' && deps.autoRetry?.has(sessionId)) return
  if ((await deps.sessions.get(sessionId))?.state.paused) {
    await writer.status(sessionId, { status: 'paused', unread: false, activity })
    return
  }
  if (outcome === 'stopped') {
    await writer.status(sessionId, { status: 'idle', unread: false, activity })
    return
  }
  const session = await deps.sessions.get(sessionId)
  if (!session) return
  const { blocks } = await deps.chat.read(sessionId)
  const end = endStatus(outcome, blocks, await pendingWaits(deps, session))
  await writer.status(sessionId, { ...end, activity })
}
