import type { ReactNode } from 'react'
import { notImplemented } from '../../lib/sessions/not-implemented'

/** AC-42: BottomBar's default queue: W3's `<QueueButton onOpenSession={onOpenSession} />` (spec 049). */
export function defaultQueue(onOpenSession: (sessionId: string) => void): ReactNode {
  return notImplemented(`defaultQueue(${typeof onOpenSession})`)
}
