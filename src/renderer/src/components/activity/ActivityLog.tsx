import type { ReactElement } from 'react'
import type { ActivityRun } from '@shared/assets/activity'
import { pending } from '@shared/assets/pending'

export type ActivityLogProps = {
  runs: readonly ActivityRun[]
  /** Session filter; undefined = all chats. */
  sessionId?: string
  onSession: (sessionId: string | undefined) => void
  /** Opens the session at that run. */
  onOpenSession: (sessionId: string) => void
  now: number
}

/**
 * The activity log (PRD R8, replaces spec 037's page): a session `Selector`, then a `List` of `activityRow`s
 * with a `StatusDot` by tone; a row expands (`Collapsible`) to its steps (tool calls or the job step).
 * `EmptyState` "No activity yet". Replaces `ActivityPage`, `ActivityRows`, `ActivityInspector`, `ActivityHeader`.
 */
export function ActivityLog(props: ActivityLogProps): ReactElement {
  return pending('ActivityLog', props)
}
