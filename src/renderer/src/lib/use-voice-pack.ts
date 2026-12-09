import { useCallback, useEffect, useState } from 'react'
import { invoke } from './ipc'
import { errorMessage } from './screen-state'
import type { VoicePackActionId } from './voice-pack-view'

/** The voice pack card's own state: the remembered skip choice and the import from a file. */
export function useVoicePack(run: { install: () => void; cancel: () => void }) {
  const [skipped, setSkipped] = useState(false)
  const [isImporting, setImporting] = useState(false)
  const [importError, setImportError] = useState<string | undefined>()

  useEffect(() => {
    let isCurrent = true
    void invoke('settings:get').then((s) => isCurrent && setSkipped(s.voicePack.skipped))
    return () => {
      isCurrent = false
    }
  }, [])

  const importFile = useCallback(async () => {
    setImporting(true)
    setImportError(undefined)
    try {
      await invoke('voices:pickPack') // null = cancelled; modules:changed refreshes the card
    } catch (e) {
      setImportError(errorMessage(e))
    } finally {
      setImporting(false)
    }
  }, [])

  const setSkip = useCallback(async (value: boolean) => {
    setSkipped((await invoke('settings:setVoicePackSkipped', { skipped: value })).voicePack.skipped)
  }, [])

  const act = (id: VoicePackActionId) => {
    setImportError(undefined)
    if (id === 'download') {
      void setSkip(false)
      run.install()
    } else if (id === 'cancel') run.cancel()
    else if (id === 'import') void importFile()
    else void setSkip(true)
  }
  return { skipped, isImporting, importError, act }
}
