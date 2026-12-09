import { useEffect, useState } from 'react'
import type { ClaudeUsage } from '@shared/claude'
import { invoke, onEvent } from './ipc'

/** Latest limits the CLI reported in this session (null until a chat turn has run). */
export function useClaudeUsage(): ClaudeUsage | null {
  const [usage, setUsage] = useState<ClaudeUsage | null>(null)
  useEffect(() => {
    void invoke('claude:usage')
      .then(setUsage)
      .catch(() => undefined) // the bar says "not available"; nothing else depends on it
    return onEvent('claude:usageChanged', setUsage)
  }, [])
  return usage
}
