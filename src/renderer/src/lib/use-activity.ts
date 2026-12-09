import { useEffect, useRef } from 'react'
import type { ActivityRun } from '@shared/activity'
import { invoke, onEvent } from './ipc'
import { useLoad } from './use-load'

const load = () => invoke('activity:list')
const REFRESH_MS = 1500

/** Runs across all generations; reloads (at most every 1.5 s) whenever any chat changes. */
export function useActivity() {
  const { data, isLoaded, error, reload, retry } = useLoad<ActivityRun[]>(load, [])
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => {
    const off = onEvent('chat:event', () => {
      if (timer.current) return
      timer.current = setTimeout(() => {
        timer.current = undefined
        void reload()
      }, REFRESH_MS)
    })
    return () => {
      off()
      clearTimeout(timer.current)
    }
  }, [reload])
  return { runs: data, isLoaded, error, retry, reload }
}
