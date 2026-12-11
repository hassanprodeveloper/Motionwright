import { JobEvent } from '../../jobs'
import { SessionEvent, SessionsChanged } from '../../session-events'
import { dictationEvents } from './contract-dictation'
import { appControlEvents } from './contract-app-control'
import { elementsEvents } from './contract-elements'
import { engineEvents } from './contract-engine'
import { outputsEvents } from './contract-outputs'

/** Events pushed from main to the renderer by the harness. Domains add theirs via their contract file. */
export const harnessEvents = {
  'session:event': SessionEvent,
  'sessions:changed': SessionsChanged,
  'jobs:changed': JobEvent,
  ...engineEvents,
  ...outputsEvents,
  ...elementsEvents,
  ...dictationEvents,
  ...appControlEvents,
} as const
