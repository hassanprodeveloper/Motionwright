import { useCallback, useEffect, useState } from 'react'
import type { UserMessage } from '@shared/blocks'
import { applyChatEvent } from './chat-state'
import type { ChatState } from './chat-state'
import { invoke, onEvent } from './ipc'
import { errorMessage } from './screen-state'

export function useChat(id: string) {
  const [state, setState] = useState<ChatState>({ blocks: [], status: 'idle' })
  const [isOpened, setOpened] = useState(false)
  const [openError, setOpenError] = useState<string | null>(null)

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
    const off = onEvent('chat:event', (event) => setState((s) => applyChatEvent(s, event, id)))
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void open()
    return off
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
