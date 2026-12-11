import { useEffect } from 'react'
import type { IpcEvent } from '@shared/ipc/contract'
import { onEvent } from './ipc'
import { useLoad } from './use-load'

/** Quiet time after the last push before reloading, so a burst of events costs one IPC call. */
export const LIVE_RELOAD_MS = 400

/**
 * `useLoad` that also reloads (debounced) whenever one of `events` is pushed from main, so a page
 * stays current without polling. Pass a stable `events` array (a module constant).
 */
export function useLiveLoad<T>(load: () => Promise<T>, initial: T, events: readonly IpcEvent[]) {
  const loaded = useLoad(load, initial)
  const { reload } = loaded
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const schedule = (): void => {
      clearTimeout(timer)
      timer = setTimeout(() => void reload(), LIVE_RELOAD_MS)
    }
    const offs = events.map((e) => onEvent(e, schedule))
    return () => {
      clearTimeout(timer)
      offs.forEach((off) => off())
    }
  }, [events, reload])
  return loaded
}
