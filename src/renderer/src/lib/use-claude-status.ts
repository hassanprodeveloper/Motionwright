import { useCallback, useEffect, useState } from 'react'
import type { ClaudeStatus } from '@shared/claude'
import { invoke, onEvent } from './ipc'

type Action = 'claude:recheck' | 'claude:login' | 'claude:install' | 'claude:update'

export function useClaudeStatus() {
  const [status, setStatus] = useState<ClaudeStatus | null>(null)
  const [isBusy, setIsBusy] = useState(false)
  const [installCommand, setInstallCommand] = useState<string | null>(null)
  /** True when the last install, update or sign-in finished without changing the state. */
  const [didntWork, setDidntWork] = useState(false)

  useEffect(() => {
    void invoke('claude:status').then(setStatus)
    void invoke('claude:installCommand').then(setInstallCommand)
    return onEvent('claude:statusChanged', setStatus)
  }, [])

  const run = useCallback(
    async (channel: Action) => {
      setIsBusy(true)
      setDidntWork(false)
      try {
        const next = await invoke(channel)
        setDidntWork(channel !== 'claude:recheck' && next.state === status?.state)
        setStatus(next)
      } finally {
        setIsBusy(false)
      }
    },
    [status?.state],
  )

  return {
    status,
    isBusy,
    didntWork,
    installCommand,
    recheck: () => run('claude:recheck'),
    signIn: () => run('claude:login'),
    install: () => run('claude:install'),
    update: () => run('claude:update'),
    openTerminal: () => void invoke('claude:openTerminal'),
  }
}
