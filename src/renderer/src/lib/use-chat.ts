import { useCallback, useEffect, useRef, useState } from 'react'
import type { UserMessage } from '@shared/blocks'
import type { SendMode } from '@shared/blocks-stream'
import type { ChatEvent } from '@shared/chat'
import { applyChatEvent, emptyChat } from './chat-state'
import type { ChatState } from './chat-state'
import { invoke, onEvent } from './ipc'
import { errorMessage } from './screen-state'

export function useChat(id: string) {
  const [state, setState] = useState<ChatState>(emptyChat)
  const [isOpened, setOpened] = useState(false)
  const [openError, setOpenError] = useState<string | null>(null)
  const pending = useRef<ChatEvent[]>([])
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
      const events = pending.current
      pending.current = []
      setState((s) => events.reduce((acc, e) => applyChatEvent(acc, e, id), s))
    }
    const push = (event: ChatEvent) => {
      pending.current.push(event)
      if (!frame.current) frame.current = requestAnimationFrame(flush)
    }
    const off = onEvent('chat:event', push)
    // Dev only: lets a recorded stream be replayed without spending a turn.
    const replay = (e: Event) =>
      (e as CustomEvent<object[]>).detail.forEach((ev) =>
        push({ generationId: id, ...ev } as ChatEvent),
      )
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

  const send = useCallback(
    (message: UserMessage, mode?: SendMode) => invoke('chat:send', { id, message, mode }),
    [id],
  )
  const cancel = useCallback(() => void invoke('chat:cancel', { id }), [id])
  return {
    ...state,
    isOpened,
    openError,
    reopen: open,
    send,
    /** Typed text: delivered at once when idle, otherwise it waits in the main process queue. */
    submit: (text: string, attachments: string[] = []) =>
      send(
        { kind: 'text', text: text.trim(), ...(attachments.length ? { attachments } : {}) },
        'queue',
      ),
    /** Takes a waiting message back (a no-op when it was already delivered). */
    cancelQueued: (queuedId: string) => invoke('chat:cancelQueued', { id, queuedId }),
    /** Stops the running turn and runs this text at once. */
    sendNow: (text: string, attachments: string[] = []) =>
      send(
        { kind: 'text', text: text.trim(), ...(attachments.length ? { attachments } : {}) },
        'interrupt',
      ),
    retry: () => void invoke('chat:retry', { id }),
    cancel,
    cancelRender: () => void invoke('render:cancel', { id }),
    cancelVoiceover: () => void invoke('voiceover:cancel', { id }),
    retryRender: () => void invoke('render:retry', { id }),
  }
}
