import type { ChatOpened } from '@shared/ipc/harness/contract-chat'
import type { SessionEvent } from '@shared/session-events'
import type { SessionStatus } from '@shared/sessions'
import { notImplemented } from '../sessions/not-implemented'
import type { ChatViewState } from './events'

export type OpenSessionChatDeps = {
  sessionId: string
  status: SessionStatus
  /** `session:event` listener; returns the unsubscribe. */
  subscribe: (listener: (event: SessionEvent) => void) => () => void
  /** `chat:open`. */
  open: (sessionId: string) => Promise<ChatOpened>
  /** Every new view state (the hook's setState). */
  onState: (state: ChatViewState) => void
}

/**
 * AC-38, the core of `use-session-chat` (P1-20): subscribes first, buffers events while `chat:open`
 * is in flight, then `fromOpened` + `applyBuffered`, then applies live events with
 * `applySessionEvent`. A gap (in the buffer or live) calls `chat:open` again, buffering anew.
 * `ready` resolves after the first state; `stop` unsubscribes and ignores late results.
 */
export function openSessionChat(deps: OpenSessionChatDeps): {
  ready: Promise<void>
  stop: () => void
} {
  return notImplemented(`openSessionChat(${deps.sessionId})`)
}
