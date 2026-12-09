import { useCallback, useEffect, useState } from 'react'
import { errorMessage } from './screen-state'

/**
 * Loads data once (and again on `retry`), exposing loading and error state so a failed IPC call
 * becomes an ErrorState with Retry instead of a blank page.
 */
export function useLoad<T>(load: () => Promise<T>, initial: T) {
  const [data, setData] = useState<T>(initial)
  const [isLoaded, setLoaded] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async () => {
    try {
      setData(await load())
      setError(null)
      setLoaded(true)
    } catch (e) {
      setError(errorMessage(e))
    }
  }, [load])

  const retry = useCallback(async () => {
    setError(null)
    setLoaded(false)
    await reload()
  }, [reload])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void reload()
  }, [reload])

  return { data, setData, isLoaded, error, reload, retry }
}
