import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { UserMessage } from '@shared/blocks'
import type { ChatEvent } from '@shared/chat'
import { invokePort, submitText } from './chat-port'
import { emptyQueue, nextToSend, removeQueued, sendNow } from './chat-queue'
import type { QueueState } from './chat-queue'
import { applyChatEvent } from './chat-state'
import type { ChatState } from './chat-state'
import { applyStreamEvent, coalesceDeltas } from './chat-stream'
import { invoke, onEvent } from './ipc'
import { errorMessage } from './screen-state'

/** Both kinds of event, tolerant of types this build does not know. */
const fold = (state: ChatState, event: unknown, id: string): ChatState =>
  applyStreamEvent(applyChatEvent(state, event as ChatEvent, id), event, id)

export function useChat(id: string) {
  const [state, setState] = useState<ChatState>({ blocks: [], status: 'idle' })
  const [isOpened, setOpened] = useState(false)
  const [openError, setOpenError] = useState<string | null>(null)
  const [queue, setQueue] = useState<QueueState>(emptyQueue)
  const queue$ = useRef<unknown[]>([])
  const frame = useRef(0)
  const port = useMemo(() => invokePort(id), [id])

  const open = useCallback(async () => {
    try {
      const blocks = await invoke('chat:open', { id })
      setState((s) => ({ ...s, blocks }))
      setOpenError(null)
      setOpened(true)
    } catch (e) {
      setOpenError(errorMessage(e))
    }
  }, [id])

  useEffect(() => {
    // Events pile up and are applied once per animation frame, so a fast token stream costs one render per frame.
    const flush = () => {
      frame.current = 0
      const events = coalesceDeltas(queue$.current)
      queue$.current = []
      setState((s) => events.reduce<ChatState>((acc, e) => fold(acc, e, id), s))
    }
    const push = (event: unknown) => {
      queue$.current.push(event)
      if (!frame.current) frame.current = requestAnimationFrame(flush)
    }
    const off = onEvent('chat:event', push)
    // Dev only: lets a recorded stream be replayed without spending a turn.
    const replay = (e: Event) =>
      (e as CustomEvent<object[]>).detail.forEach((ev) => push({ generationId: id, ...ev }))
    if (import.meta.env.DEV) window.addEventListener('mw-chat-replay', replay)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void open()
    return () => {
      off()
      window.removeEventListener('mw-chat-replay', replay)
      cancelAnimationFrame(frame.current)
      frame.current = 0
    }
  }, [id, open])

  // A queued message goes out once Claude is idle again (the main process refuses to start a second turn).
  // `isHeld` stops a loop: while a delivery is in flight, or after one was refused, nothing else is sent.
  const [isHeld, setHeld] = useState(false)
  const ready = { status: state.status, isOpened, blocks: state.blocks }
  const head = isHeld ? undefined : nextToSend(queue, ready)
  useEffect(() => {
    if (!head) return
    /* eslint-disable react-hooks/set-state-in-effect */
    setHeld(true)
    setQueue((q) => removeQueued(q, head.id))
    /* eslint-enable react-hooks/set-state-in-effect */
    port
      .send({ kind: 'text', text: head.text }, 'now')
      .then(() => setHeld(false))
      .catch(() => setQueue((q) => ({ ...q, items: [head, ...q.items] })))
  }, [head, port])
  useEffect(() => {
    // A refused delivery is tried again only after Claude has been seen working.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (state.status === 'thinking') setHeld(false)
  }, [state.status])

  const send = useCallback((message: UserMessage) => invoke('chat:send', { id, message }), [id])
  const submit = useCallback(
    async (text: string) => {
      const next = await submitText(port, state.status, queue, text, () => crypto.randomUUID())
      setQueue(next)
    },
    [port, state.status, queue],
  )
  const cancel = useCallback(() => void invoke('chat:cancel', { id }), [id])
  return {
    ...state,
    isOpened,
    openError,
    queue,
    reopen: open,
    send,
    submit,
    cancelQueued: (qid: string) => setQueue((q) => removeQueued(q, qid)),
    /** Interrupts the turn: the chosen message goes first and is sent as soon as Claude stops. */
    sendQueuedNow: (qid: string) => {
      setQueue((q) => sendNow(q, qid))
      if (state.status === 'thinking') cancel()
    },
    retry: () => void invoke('chat:retry', { id }),
    cancel,
    cancelRender: () => void invoke('render:cancel', { id }),
    retryRender: () => void invoke('render:retry', { id }),
  }
}
