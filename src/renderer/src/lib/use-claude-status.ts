import { useCallback, useEffect, useState } from 'react'
import type { ClaudeStatus } from '@shared/claude'
import { invoke, onEvent } from './ipc'

export function useClaudeStatus() {
  const [status, setStatus] = useState<ClaudeStatus | null>(null)
  const [isBusy, setIsBusy] = useState(false)

  useEffect(() => {
    void invoke('claude:status').then(setStatus)
    return onEvent('claude:statusChanged', setStatus)
  }, [])

  const run = useCallback(async (channel: 'claude:recheck' | 'claude:login') => {
    setIsBusy(true)
    try {
      setStatus(await invoke(channel))
    } finally {
      setIsBusy(false)
    }
  }, [])

  return {
    status,
    isBusy,
    recheck: () => run('claude:recheck'),
    signIn: () => run('claude:login'),
  }
}
