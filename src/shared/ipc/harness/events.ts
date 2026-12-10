import { JobEvent } from '../../jobs'
import { SessionEvent, SessionsChanged } from '../../session-events'

/** Events pushed from main to the renderer by the harness. Owners may add entries for their domain. */
export const harnessEvents = {
  'session:event': SessionEvent,
  'sessions:changed': SessionsChanged,
  'jobs:changed': JobEvent,
} as const
