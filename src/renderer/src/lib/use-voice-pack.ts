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
    // Until W4 builds settings (spec 050) the channel rejects "Not built yet"; the card shows unskipped.
    void invoke('settings:get').then(
      (s) => isCurrent && setSkipped(s.voicePackSkipped),
      () => undefined,
    )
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
    setSkipped(value) // shown at once; saved through settings:update when W4 builds it
    try {
      setSkipped((await invoke('settings:update', { voicePackSkipped: value })).voicePackSkipped)
    } catch {
      // not saved yet: the choice holds for this run only
    }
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
