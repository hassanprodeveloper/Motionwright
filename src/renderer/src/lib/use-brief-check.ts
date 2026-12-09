import { useEffect, useState } from 'react'
import type { BriefCheck } from '@shared/design-brief'
import { invoke } from './ipc'

/** Checks pasted brief text in main after a short pause; the result is for the text it was asked about. */
export function useBriefCheck(text: string, delayMs = 250): BriefCheck | undefined {
  const [state, setState] = useState<{ text: string; check: BriefCheck } | undefined>()
  useEffect(() => {
    if (!text.trim()) return
    const timer = setTimeout(() => {
      void invoke('brief:validate', { markdown: text }).then((check) => setState({ text, check }))
    }, delayMs)
    return () => clearTimeout(timer)
  }, [text, delayMs])
  return state?.text === text ? state.check : undefined
}
