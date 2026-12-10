import { appContract } from './contract-app'
import { brandContract } from './contract-brand'
import { chatContract } from './contract-chat'
import { elementsContract } from './contract-elements'
import { engineContract } from './contract-engine'
import { jobsContract } from './contract-jobs'
import { outputsContract } from './contract-outputs'
import { sessionsContract } from './contract-sessions'
import { toolsContract } from './contract-tools'
import { harnessEvents } from './events'

/**
 * The harness IPC contract (ADR 0020–0023). At cutover (BUILD-PLAN phase 0) it replaces
 * `src/shared/ipc/contract.ts`; kept domain files (modules, voices, storage, activity, diagnostics,
 * appdata, media, core) are spread in by their owners.
 */
export const harnessContract = {
  ...sessionsContract,
  ...chatContract,
  ...engineContract,
  ...toolsContract,
  ...jobsContract,
  ...outputsContract,
  ...elementsContract,
  ...brandContract,
  ...appContract,
} as const

export { harnessEvents }
export type HarnessContract = typeof harnessContract
