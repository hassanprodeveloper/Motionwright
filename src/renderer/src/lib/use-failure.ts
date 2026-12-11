import { useCallback, useState } from 'react'
import { errorMessage } from './screen-state'

/**
 * One place for a page's failed actions: `run(work)` clears the last failure, awaits the work and keeps
 * its plain message for an error `Banner`. Resolves `true` when the work succeeded.
 */
export function useFailure() {
  const [failure, setFailure] = useState<string | null>(null)
  const run = useCallback(async (work: Promise<unknown>): Promise<boolean> => {
    setFailure(null)
    try {
      await work
      return true
    } catch (e) {
      setFailure(errorMessage(e))
      return false
    }
  }, [])
  const clear = useCallback(() => setFailure(null), [])
  return { failure, run, clear }
}
