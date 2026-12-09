import { useCallback, useEffect, useRef, useState } from 'react'
import type { UserMessage } from '@shared/blocks'
import type { ChatEvent } from '@shared/chat'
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
  const queue = useRef<unknown[]>([])
  const frame = useRef(0)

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
      const events = coalesceDeltas(queue.current)
      queue.current = []
      setState((s) => events.reduce<ChatState>((acc, e) => fold(acc, e, id), s))
    }
    const push = (event: unknown) => {
      queue.current.push(event)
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

  const send = useCallback((message: UserMessage) => invoke('chat:send', { id, message }), [id])
  return {
    ...state,
    isOpened,
    openError,
    reopen: open,
    send,
    retry: () => void invoke('chat:retry', { id }),
    cancel: () => void invoke('chat:cancel', { id }),
    cancelRender: () => void invoke('render:cancel', { id }),
    retryRender: () => void invoke('render:retry', { id }),
  }
}
