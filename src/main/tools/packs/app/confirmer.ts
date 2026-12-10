import type { ConfirmInput, ConfirmResult } from '@shared/ipc/harness/contract-app-control'
import type { ConfirmStore } from './confirm'
import { perform } from './perform'
import { actionOf } from './tiers'
import type { AppPorts } from './types'

/**
 * Behind `app:confirm`: the only way a `confirm` action runs (AC-3). The token is checked against the
 * session and card, used once, and carries the exact input the card showed.
 */
export function createConfirmer(store: ConfirmStore, ports: AppPorts) {
  const settle = async (i: ConfirmInput, state: ConfirmResult['state'], result?: string) => {
    await ports.chat
      .patch(i.sessionId, i.blockId, { state, ...(result ? { result } : {}) })
      .catch(() => undefined)
    return { state, ...(result ? { result } : {}) } satisfies ConfirmResult
  }
  return async (i: ConfirmInput): Promise<ConfirmResult> => {
    const taken = store.take(i.token, i.sessionId, i.blockId)
    if (taken.kind !== 'ok') return settle(i, 'expired', 'This card is no longer valid. Ask again.')
    if (i.decision === 'cancel') return settle(i, 'cancelled')
    const { tool, action, input } = taken.pending
    const def = actionOf(tool, action)
    if (!def) return settle(i, 'failed', 'This action no longer exists.')
    const done = await perform(
      def,
      input,
      { actor: 'user', sessionId: i.sessionId, tool, action },
      ports,
    )
    return done.ok ? settle(i, 'done', done.summary) : settle(i, 'failed', done.error)
  }
}
