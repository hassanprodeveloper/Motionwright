import type { ChatOpened } from '@shared/ipc/harness/contract-chat'
import type { SessionEvent } from '@shared/session-events'
import type { SessionStatus } from '@shared/sessions'
import { applyBuffered, applySessionEvent, fromOpened, type ChatViewState } from './events'

export type OpenSessionChatDeps = {
  sessionId: string
  status: SessionStatus
  /** `session:event` listener; returns the unsubscribe. */
  subscribe: (listener: (event: SessionEvent) => void) => () => void
  /** `chat:open`. */
  open: (sessionId: string) => Promise<ChatOpened>
  /** Every new view state (the hook's setState). */
  onState: (state: ChatViewState) => void
  /** A failed `chat:open` (unknown session, IPC error). */
  onError?: (error: unknown) => void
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
  let stopped = false
  let state: ChatViewState | null = null
  let buffer: SessionEvent[] | null = []
  let markReady: () => void = () => {}
  const ready = new Promise<void>((resolve) => (markReady = resolve))

  const publish = (next: ChatViewState): void => {
    state = next
    deps.onState(next)
    markReady()
  }

  const load = (): void => {
    buffer = []
    deps.open(deps.sessionId).then(
      (opened) => {
        if (stopped) return
        const pending = buffer ?? []
        buffer = null
        const base = fromOpened(deps.sessionId, state?.status ?? deps.status, opened)
        const r = applyBuffered(base, pending)
        publish(r.state)
        if (r.reload) load()
      },
      (error: unknown) => {
        if (stopped) return
        buffer = null
        deps.onError?.(error)
        markReady()
      },
    )
  }

  const unsubscribe = deps.subscribe((event) => {
    if (stopped || event.sessionId !== deps.sessionId) return
    if (buffer) {
      buffer.push(event)
      return
    }
    if (!state) return
    const r = applySessionEvent(state, event)
    if (r.reload) load()
    else if (r.state !== state) publish(r.state)
  })
  load()

  return {
    ready,
    stop: () => {
      stopped = true
      unsubscribe()
    },
  }
}
