import { useEffect, useState } from 'react'
import type { EngineStatus } from '@shared/ipc/harness/contract-engine'
import { invoke, onEvent } from '../ipc'
import type { EngineAction } from './settings-view'

const CHANNEL = {
  recheck: 'engine:recheck',
  install: 'engine:install',
  update: 'engine:update',
  login: 'engine:login',
} as const satisfies Record<EngineAction, string>

/** The engine's health for Setup, the readiness screen and Settings (AC-49, W1's `engine:*`). */
export function useEngine() {
  const [status, setStatus] = useState<EngineStatus | null>(null)
  const [isBusy, setIsBusy] = useState(false)
  const [installCommand, setInstallCommand] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  /** True when the last install, update or sign-in finished without changing the state. */
  const [didntWork, setDidntWork] = useState(false)

  useEffect(() => {
    const fail = (e: unknown): void => setError(e instanceof Error ? e.message : String(e))
    invoke('engine:status').then(setStatus, fail)
    invoke('engine:installCommand').then(setInstallCommand, () => undefined)
    return onEvent('engine:statusChanged', setStatus)
  }, [])

  const act = async (action: EngineAction): Promise<void> => {
    setIsBusy(true)
    setDidntWork(false)
    setError(null)
    try {
      const next = await invoke(CHANNEL[action])
      setDidntWork(action !== 'recheck' && next.state === status?.state)
      setStatus(next)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setIsBusy(false)
    }
  }

  return {
    status,
    isBusy,
    error,
    didntWork,
    installCommand,
    act,
    openTerminal: () => void invoke('engine:openTerminal'),
  }
}

export type EngineHook = ReturnType<typeof useEngine>
