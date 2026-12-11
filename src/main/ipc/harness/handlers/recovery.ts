import type { JobHold } from '../../../harness/ports'
import type { AutoRetry } from '../../../harness/turn/auto-retry'
import type { Pauser } from '../../../harness/turn/pauser'
import type { HarnessHandlers } from '../register'

type Channels =
  | 'chat:cancelWait'
  | 'jobs:pause'
  | 'jobs:continue'
  | 'jobs:pauseAll'
  | 'jobs:resumeAll'
  | 'jobs:queueState'

export type RecoveryHandlerDeps = {
  autoRetry: Pick<AutoRetry, 'cancelByToken'>
  pauser: Pick<Pauser, 'pause' | 'continue'>
  hold: Pick<JobHold, 'pauseAll' | 'resumeAll' | 'pausedAll'>
}

/** Spec 054: cancel a wait, pause and continue a chat, pause the whole queue. */
export const recoveryHandlers = ({
  autoRetry,
  pauser,
  hold,
}: RecoveryHandlerDeps): Pick<HarnessHandlers, Channels> => ({
  'chat:cancelWait': ({ id, token }) => autoRetry.cancelByToken(id, token),
  'jobs:pause': ({ sessionId }) => pauser.pause(sessionId),
  'jobs:continue': ({ sessionId }) => pauser.continue(sessionId),
  'jobs:pauseAll': () => hold.pauseAll(),
  'jobs:resumeAll': () => hold.resumeAll(),
  'jobs:queueState': async () => ({ pausedAll: hold.pausedAll() }),
})
