import type { ReactNode } from 'react'
import type { HealthNote } from '../../lib/nav-view'
import { notImplemented } from '../../lib/sessions/not-implemented'

type Props = {
  /** Passed to W3's `QueueButton({ onOpenSession })` (spec 049): a job row opens its chat. */
  onOpenSession: (sessionId: string) => void
  health: HealthNote
  onOpenSetup: () => void
  /** Replaces the default `<QueueButton onOpenSession={…} />` (tests pass a stand-in). */
  queue?: ReactNode
}

/**
 * AC-42: a bar under the shell: W3's QueueButton (button + its QueueSheet) on the left, the
 * module-health StatusDot + label (opens Setup) on the right.
 */
export function BottomBar(props: Props): ReactNode {
  return notImplemented(`BottomBar(${props.health.label})`)
}
