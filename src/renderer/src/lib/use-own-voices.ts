import { useCallback } from 'react'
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
  const usage = useCallback(
    async (id: string) => (await invoke('library:usage', { library: 'voices', id })).count,
    [],
  )
  const previewUrl = useCallback(
    (id: string) => invoke('library:previewUrl', { library: 'voices', id }),
    [],
  )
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
