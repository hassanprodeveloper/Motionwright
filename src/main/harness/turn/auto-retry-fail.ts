import type { AutoRetryDeps } from './auto-retry-types'

/** Usage-limit waits allowed for one original turn before the error is shown. */
export const MAX_LIMIT_WAITS = 24

/** Gives up on an automatic retry: a retryable error in the chat and the session `failed` + unread. */
export async function failTurn(deps: AutoRetryDeps, id: string, message: string): Promise<void> {
  const block = {
    type: 'error',
    at: deps.clock.now(),
    id: deps.newId(),
    message,
    canRetry: true,
  } as const
  await deps.chat.add(id, block).catch(() => undefined)
  await deps.writer.status(id, {
    status: 'failed',
    unread: true,
    activity: { kind: 'idle', queued: 0 },
  })
}
