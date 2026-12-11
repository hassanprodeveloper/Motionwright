// Adapted from Orca src/renderer/src/components/dictation/use-dictation-queued-send.ts (MIT, © 2026 Lovecast Inc.).
// Orca also holds a terminal's Enter; the composer's Send is the only send here.
import { useCallback, useEffect, useInsertionEffect, useRef, useState, type RefObject } from 'react'
import { isDictationUnderway, type DictationSession } from '@shared/dictation/session-machine'
import { dispatchDictationControl } from './control-events'
import type { DictationKeptRecording } from './kept-recording'

type QueuedSend = (stillQueued: () => boolean) => void | Promise<void>

type ComposerSendQueue = (root: HTMLElement, send: () => void) => boolean
let composerSendQueue: ComposerSendQueue | null = null

/**
 * A composer's Send: while it's being dictated into, it waits for the last words to land and render,
 * then sends them too.
 */
export function useSendAfterDictation<Intent>(
  root: RefObject<HTMLElement | null>,
  sendMessage: (intent?: Intent) => void,
): (intent?: Intent) => void {
  const pendingRef = useRef<{ intent?: Intent } | null>(null)
  const [landedTick, setLandedTick] = useState(0)
  // Insertion effect: a chat hidden by Activity still commits this render but runs no other effects until shown.
  useInsertionEffect(() => {
    const pending = pendingRef.current
    pendingRef.current = null
    if (pending) {
      // The send updates state, which an insertion effect may not.
      queueMicrotask(() => sendMessage(pending.intent))
    }
  }, [landedTick, sendMessage])
  return (intent) => {
    const queue = (): void => {
      pendingRef.current = { intent }
      setLandedTick((tick) => tick + 1)
    }
    if (!root.current || !composerSendQueue?.(root.current, queue)) sendMessage(intent)
  }
}

/** Send during a dictation stops it, then sends once its words have landed. */
export function useDictationQueuedSend(
  sessionRef: RefObject<DictationSession>,
  keptRef: RefObject<DictationKeptRecording | null>,
) {
  const queuedRef = useRef<{ run: number; send: QueuedSend } | null>(null)
  const [queued, setQueued] = useState(false)

  const queue = useCallback(
    (send: QueuedSend): boolean => {
      const { phase, run, sessionId } = sessionRef.current
      if (sessionId === null || !(isDictationUnderway(phase) || phase === 'stopping')) return false
      queuedRef.current = { run, send }
      setQueued(true)
      dispatchDictationControl('stop')
      return true
    },
    [sessionRef],
  )

  useEffect(() => {
    composerSendQueue = (root, send) =>
      keptRef.current?.target?.root === root && queue(() => send())
    return () => {
      composerSendQueue = null
    }
  }, [keptRef, queue])

  const clear = useCallback(() => {
    queuedRef.current = null
    setQueued(false)
  }, [])

  /** Runs this session's queued send once its words land, none if any went to the clipboard; the pill waits for it. */
  const release = useCallback(
    async (run: number): Promise<void> => {
      const pending = queuedRef.current
      const delivery = keptRef.current?.deliver
      if (pending?.run !== run || !delivery) {
        clear()
        return
      }
      const landed = await delivery.settled()
      // A cancel or failure while the words were landing drops the send.
      const stillQueued = (): boolean => sessionRef.current.run === run
      try {
        if (landed && stillQueued()) await pending.send(stillQueued)
      } finally {
        // A later session may have queued its own send meanwhile; leave that one alone.
        if (queuedRef.current === pending) clear()
      }
    },
    [keptRef, sessionRef, clear],
  )

  return { queued, release, clear }
}
