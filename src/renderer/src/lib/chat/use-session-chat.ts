import { useEffect, useState } from 'react'
import type { OutputDetail } from '@shared/assets/gallery'
import type { SendMode } from '@shared/blocks-stream'
import type { UserMessage } from '@shared/chat-blocks'
import type { SessionStatus } from '@shared/sessions'
import { invoke, onEvent } from '../ipc'
import { errorMessage } from '../screen-state'
import type { ChatViewState } from './events'
import { openSessionChat } from './open-session-chat'

type Outputs = Record<string, OutputDetail | null | undefined>

/** Fetches `outputs:get` once per output shown in the chat (and again on `outputs:changed`). */
function useOutputs(state: ChatViewState | null): Outputs {
  const [outputs, setOutputs] = useState<Outputs>({})
  const [version, setVersion] = useState(0)
  const sessionId = state?.sessionId
  const ids = [
    ...new Set((state?.blocks ?? []).flatMap((b) => (b.type === 'output' ? [b.outputId] : []))),
  ]
  const key = ids.join(',')
  useEffect(
    () =>
      onEvent('outputs:changed', (p) => {
        if (!p.sessionId || p.sessionId === sessionId) setVersion((v) => v + 1)
      }),
    [sessionId],
  )
  useEffect(() => {
    if (!sessionId || key === '') return
    let live = true
    for (const outputId of key.split(',')) {
      invoke('outputs:get', { sessionId, outputId }).then(
        (detail) => live && setOutputs((o) => ({ ...o, [outputId]: detail })),
        () => live && setOutputs((o) => ({ ...o, [outputId]: null })),
      )
    }
    return () => {
      live = false
    }
  }, [sessionId, key, version])
  return outputs
}

/**
 * One open chat (spec 050 AC-37, AC-38): `openSessionChat` subscribes to `session:event` first, then
 * `chat:open`, and keeps the state live. Actions go to `chat:*`; a refusal shows as `error`.
 */
export function useSessionChat(sessionId: string, status: SessionStatus) {
  const [state, setState] = useState<ChatViewState | null>(null)
  const [error, setError] = useState<string | null>(null)
  const outputs = useOutputs(state?.sessionId === sessionId ? state : null)

  useEffect(() => {
    const chat = openSessionChat({
      sessionId,
      status,
      subscribe: (listener) => onEvent('session:event', listener),
      open: (id) => invoke('chat:open', { id }),
      onState: setState,
      onError: (e) => setError(errorMessage(e)),
    })
    return chat.stop
    // The status only seeds the first state; later status comes from `status` events.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId])

  const run = (work: () => Promise<unknown>): void => {
    setError(null)
    work().catch((e: unknown) => setError(errorMessage(e)))
  }

  return {
    state: state?.sessionId === sessionId ? state : null,
    outputs,
    error,
    clearError: () => setError(null),
    send: (message: UserMessage, mode: SendMode) =>
      run(() => invoke('chat:send', { id: sessionId, message, mode })),
    cancel: () => run(() => invoke('chat:cancel', { id: sessionId })),
    cancelQueued: (queuedId: string) =>
      run(() => invoke('chat:cancelQueued', { id: sessionId, queuedId })),
    retry: () => run(() => invoke('chat:retry', { id: sessionId })),
    cancelWait: (token: string) => run(() => invoke('chat:cancelWait', { id: sessionId, token })),
    pause: () => run(() => invoke('jobs:pause', { sessionId })),
    continueWork: () => run(() => invoke('jobs:continue', { sessionId })),
  }
}
