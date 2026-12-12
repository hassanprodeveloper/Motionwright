import { useCallback } from 'react'
import type { ActivityRun } from '@shared/assets/activity'
import type { IpcEvent } from '@shared/ipc/contract'
import { invoke } from '../ipc'
import { useLiveLoad } from '../use-live-load'

/** Turns and jobs change on these pushes; the log reloads after each burst. */
const EVENTS: readonly IpcEvent[] = ['jobs:changed', 'sessions:changed', 'session:event']

/** The Activity page's data: every run across chats (the page filters by chat itself). */
export function useActivity() {
  const load = useCallback(() => invoke('activity:list', {}), [])
  const list = useLiveLoad<ActivityRun[]>(load, [], EVENTS)
  return { ...list, runs: list.data }
}
