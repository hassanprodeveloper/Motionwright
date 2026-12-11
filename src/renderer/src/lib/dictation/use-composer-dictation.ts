import { useEffect, useRef, type RefObject } from 'react'
import type { ChatComposerInputHandle } from '@astryxdesign/core/Chat'
import { insertIntoComposer } from './composer-insert'
import { registerDictationComposerTarget } from './insertion-target'
import { useSendAfterDictation } from './use-dictation-queued-send'

/**
 * Spec 057: makes a composer the place dictated words land (at the caret) and returns a send that waits
 * for the last words of a running dictation before it fires.
 */
export function useComposerDictation<Mode>(send: (mode?: Mode) => void): {
  rootRef: RefObject<HTMLDivElement | null>
  inputRef: RefObject<ChatComposerInputHandle | null>
  sendAfterDictation: (mode?: Mode) => void
} {
  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<ChatComposerInputHandle>(null)
  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    return registerDictationComposerTarget({
      root,
      insert: (text) => insertIntoComposer(root, inputRef.current, text),
      focusInput: () => inputRef.current?.focus(),
    })
  }, [])
  const sendAfterDictation = useSendAfterDictation<Mode>(rootRef, send)
  return { rootRef, inputRef, sendAfterDictation }
}
