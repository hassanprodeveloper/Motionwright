import { useCallback, useEffect, useState } from 'react'
import type { UserMessage } from '@shared/blocks'
import { applyChatEvent } from './chat-state'
import type { ChatState } from './chat-state'
import { invoke, onEvent } from './ipc'

export function useChat(id: string) {
  const [state, setState] = useState<ChatState>({ blocks: [], status: 'idle' })

  useEffect(() => {
    const off = onEvent('chat:event', (event) => setState((s) => applyChatEvent(s, event, id)))
    void invoke('chat:open', { id }).then((blocks) => setState((s) => ({ ...s, blocks })))
    return off
  }, [id])

  const send = useCallback((message: UserMessage) => invoke('chat:send', { id, message }), [id])
  return {
    ...state,
    send,
    retry: () => void invoke('chat:retry', { id }),
    cancel: () => void invoke('chat:cancel', { id }),
    cancelRender: () => void invoke('render:cancel', { id }),
    retryRender: () => void invoke('render:retry', { id }),
  }
}
