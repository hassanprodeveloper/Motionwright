import type { SessionStatus } from '@shared/sessions'
import { notImplemented } from '../harness/not-implemented'

/** What happened to a session; the TurnRunner (W1) and boot report these (spec 050 AC-9). */
export type StatusTrigger =
  | { type: 'turn-started' }
  /** `needsUser`: the turn ended on questions or a plan; `waitingOnJobs`: the agent waits on jobs. */
  | { type: 'turn-ended'; needsUser: boolean; waitingOnJobs: boolean }
  | { type: 'turn-failed' }
  | { type: 'turn-stopped' }
  /** A job nobody waits on ended (ADR 0022). */
  | { type: 'job-ended-unwatched' }
  | { type: 'boot' }

/**
 * The status after `trigger`: turn-started → working; turn-ended → needs-you (needsUser), working
 * (waitingOnJobs) or done; turn-failed → failed; turn-stopped → idle; job-ended-unwatched → needs-you;
 * boot → idle when working, else unchanged.
 */
export function nextStatus(current: SessionStatus, trigger: StatusTrigger): SessionStatus {
  return notImplemented(`nextStatus(${current}, ${trigger.type})`)
}

/** done, failed and needs-you ask for the user's attention; working and idle do not. */
export function needsAttention(status: SessionStatus): boolean {
  return notImplemented(`needsAttention(${status})`)
}

/**
 * Unread after a status change: true when the new status needs attention and the session is not the
 * active tab; otherwise the previous value (a status change never clears unread; only markRead does).
 */
export function unreadAfter(input: {
  status: SessionStatus
  isActiveTab: boolean
  wasUnread: boolean
}): boolean {
  return notImplemented(`unreadAfter(${input.status})`)
}
