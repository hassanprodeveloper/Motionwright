import { useCallback, useState } from 'react'
import { invoke } from './ipc'
import { errorMessage } from './screen-state'
import { toState } from './voiceover-view'
import type { ItemState } from './voiceover-view'
import { useLoad } from './use-load'

const none = [] as const

/** The list of videos and the one-at-a-time re-voice run, with a state per video and Retry for a failed one. */
export function useVoiceover() {
  const load = useCallback(() => invoke('voiceover:list', {}), [])
  const {
    data: videos,
    error,
    retry,
    isLoaded,
  } = useLoad(load, [...none] as Awaited<ReturnType<typeof load>>)
  const [states, setStates] = useState<Record<string, ItemState>>({})
  const [isRunning, setRunning] = useState(false)

  const set = (id: string, s: ItemState) => setStates((prev) => ({ ...prev, [id]: s }))
  const one = useCallback(async (id: string) => {
    set(id, { kind: 'running' })
    try {
      set(id, toState(await invoke('voiceover:refresh', { id })))
    } catch (e) {
      set(id, { kind: 'failed', error: errorMessage(e) })
    }
  }, [])

  /** Re-voices the given videos one after the other; a failure does not stop the rest. */
  const run = useCallback(
    async (ids: readonly string[]) => {
      setRunning(true)
      try {
        for (const id of ids) await one(id)
      } finally {
        setRunning(false)
      }
    },
    [one],
  )
  return { videos, isLoaded, error, retry, states, isRunning, run, one }
}
