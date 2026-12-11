import { appContract } from './contract-app'
import { appControlContract } from './contract-app-control'
import { brandContract } from './contract-brand'
import { chatContract } from './contract-chat'
import { dictationContract } from './contract-dictation'
import { dictationExtrasContract } from './contract-dictation-extras'
import { elementsContract } from './contract-elements'
import { engineContract } from './contract-engine'
import { fontsContract } from './contract-fonts'
import { jobsContract } from './contract-jobs'
import { memoryContract } from './contract-memory'
import { outputsContract } from './contract-outputs'
import { sessionsContract } from './contract-sessions'
import { toolsContract } from './contract-tools'
import { harnessEvents } from './events'

/**
 * The harness IPC contract (ADR 0020–0023). At cutover (BUILD-PLAN phase 0) it replaces
 * `src/shared/ipc/contract.ts`; only the kept domains (modules, voices, diagnostics) are spread in beside it.
 * Storage, activity, media, attachments and collections live in the W7 contracts; their old files are deleted.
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
  ...fontsContract,
  ...appContract,
  ...dictationContract,
  ...dictationExtrasContract,
  ...appControlContract,
  ...memoryContract,
} as const

export { harnessEvents }
export type HarnessContract = typeof harnessContract
