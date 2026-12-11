import { createElement, type ReactNode } from 'react'
import { QueueButton } from '../jobs/QueueButton'

/** AC-42: BottomBar's default queue: W3's `<QueueButton onOpenSession={onOpenSession} />` (spec 049). */
export function defaultQueue(onOpenSession: (sessionId: string) => void): ReactNode {
  return createElement(QueueButton, { onOpenSession })
}
