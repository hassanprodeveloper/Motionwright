// Adapted from Orca src/renderer/src/components/dictation/use-dictation-cleanup.ts (MIT, © 2026 Lovecast Inc.).
import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import { isDictationCleanupOn } from '@shared/dictation/cleanup'
import type { DictationCleanupResult } from '@shared/dictation/cloud'
import { appendDictationText } from '@shared/dictation/transcript-spacing'
import { invoke } from '../ipc'
import type { DictationKeptRecording } from './kept-recording'
import { dictationPillAnchorFor, type DictationPillAnchor } from './pill-anchor'
import { getDictationSettings } from './settings-store'

const NOTICE_MS = 4000

export type DictationCleanupNotice = {
  kind: 'failed' | 'timed-out'
  anchor: DictationPillAnchor | null
}

/** Whether dictated text goes through AI cleanup: on, and the user agreed to send it to Claude. */
export function shouldHoldForCleanup(): boolean {
  return isDictationCleanupOn(getDictationSettings())
}

/** Runs AI cleanup on the session's held words at finish; ✕ skips it, and the words then land as heard. */
export function useDictationCleanup(keptRef: RefObject<DictationKeptRecording | null>) {
  const [cleaning, setCleaning] = useState(false)
  const [notice, setNotice] = useState<DictationCleanupNotice | null>(null)
  const skipRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    if (!notice) return
    const id = window.setTimeout(() => setNotice(null), NOTICE_MS)
    return () => window.clearTimeout(id)
  }, [notice])

  /** Lands the held words once: cleaned, or as heard when cleanup fails, takes too long or is skipped. */
  const land = useCallback(async (): Promise<void> => {
    const kept = keptRef.current
    const heard = kept?.deliver.held() ?? null
    if (!kept || heard === null) {
      kept?.deliver.releaseHeld()
      return
    }
    const requestId = crypto.randomUUID()
    let skip: (result: DictationCleanupResult) => void = () => {}
    const skipped = new Promise<DictationCleanupResult>((resolve) => (skip = resolve))
    skipRef.current = () => {
      skip({ status: 'canceled' })
      void invoke('dictation:cancelCleanUp', { requestId }).catch(() => undefined)
    }
    setNotice(null)
    setCleaning(true)
    const result = await Promise.race([
      invoke('dictation:cleanUp', { text: heard, requestId }).catch(
        (error: unknown): DictationCleanupResult => ({ status: 'failed', reason: String(error) }),
      ),
      skipped,
    ])
    skipRef.current = null
    setCleaning(false)
    // A final that arrived during cleanup follows the cleaned words instead of being dropped.
    const late = kept.deliver.held()?.slice(heard.length) ?? ''
    kept.deliver.releaseHeld(
      result.status === 'cleaned' ? appendDictationText(result.text, late.trim()) : undefined,
    )
    if (result.status === 'failed') console.warn('[dictation] AI cleanup failed:', result.reason)
    if (result.status === 'failed' || result.status === 'timed-out') {
      setNotice({ kind: result.status, anchor: dictationPillAnchorFor(kept.target) })
    }
  }, [keptRef])

  /** Skips a cleanup in progress (true), else lands any held words as heard: the session ends unfinished. */
  const interrupt = useCallback((): boolean => {
    const skip = skipRef.current
    if (skip) {
      skip()
      return true
    }
    keptRef.current?.deliver.releaseHeld()
    return false
  }, [keptRef])

  const dismissNotice = useCallback(() => setNotice(null), [])

  return { cleaning, notice, land, interrupt, dismissNotice }
}
