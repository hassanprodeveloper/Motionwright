import { useCallback } from 'react'
import { ownVoiceRef } from '@shared/voices'
import { invoke } from './ipc'
import type { useVoices } from './use-voices'

/** The user's own voices and what can be done with them; every action reloads the list. */
export function useOwnVoices(voices: ReturnType<typeof useVoices>) {
  const { reload } = voices
  const pick = useCallback(() => invoke('voices:pickOwn'), [])
  const add = useCallback(
    async (input: { path: string; name?: string; rightsConfirmed: boolean }) => {
      const added = await invoke('voices:addOwn', input)
      await reload()
      return added
    },
    [reload],
  )
  const addRecording = useCallback(
    async (input: { data: Uint8Array<ArrayBuffer>; name?: string; rightsConfirmed: boolean }) => {
      const added = await invoke('voices:addOwnFromRecording', input)
      await reload()
      return added
    },
    [reload],
  )
  const rename = useCallback(
    async (id: string, name: string) => {
      await invoke('voices:renameOwn', { id, name })
      await reload()
    },
    [reload],
  )
  const remove = useCallback(
    async (id: string) => {
      await invoke('voices:deleteOwn', { id })
      await reload()
    },
    [reload],
  )
  /** Where the voice is in use (brand kits), for the delete warning; empty when it cannot be told. */
  const usage = useCallback(
    (id: string) => invoke('voices:usage', { id }).catch((): string[] => []),
    [],
  )
  /** The playable URL of an own voice, or null when its file is gone. */
  const previewUrl = useCallback(async (id: string) => {
    const found = await invoke('voices:sampleUrl', { id: ownVoiceRef(id) })
    return 'url' in found ? found.url : null
  }, [])
  return {
    uploads: voices.data.uploads,
    pick,
    add,
    addRecording,
    rename,
    remove,
    usage,
    previewUrl,
  }
}
export type OwnVoicesApi = ReturnType<typeof useOwnVoices>
