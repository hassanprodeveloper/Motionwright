import { useCallback } from 'react'
import type { VoicesList } from './voices-view'
import { invoke } from './ipc'
import { useLoad } from './use-load'

const initial: VoicesList = { packInstalled: false, samples: [], uploads: [] }

/** The voice catalogue and whether the pack is on disk, with loading and error state. */
export function useVoices() {
  const load = useCallback(() => invoke('voices:list'), [])
  return useLoad(load, initial)
}
