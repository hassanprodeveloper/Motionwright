import { ClaudeStatus, ClaudeUsage } from '../claude'
import { ModuleView } from '../modules'
import type { z } from 'zod'
import { appDataContract } from './contract-appdata'
import { coreContract } from './contract-core'
import { diagnosticsContract } from './contract-diagnostics'
import { modulesContract } from './contract-modules'
import { voicesContract } from './contract-voices'
import { harnessContract, harnessEvents } from './harness/contract'

/** Domains kept from the old app (Claude readiness, data folder, modules, voices, diagnostics). */
export const keptContract = {
  ...coreContract,
  ...appDataContract,
  ...modulesContract,
  ...voicesContract,
  ...diagnosticsContract,
} as const

/** Every part spread into `ipcContract`; the contract test checks no channel appears twice. */
export const contractParts = [harnessContract, keptContract] as const

/**
 * Source of truth for every IPC channel, named `<domain>:<action>`. Harness channels live in
 * `harness/contract-<domain>.ts` (composed in `harness/contract.ts`); kept domains in `contract-<domain>.ts`.
 */
export const ipcContract = { ...harnessContract, ...keptContract } as const

/** Events kept from the old app, pushed from main to the renderer. */
export const keptEvents = {
  'claude:statusChanged': ClaudeStatus,
  'claude:usageChanged': ClaudeUsage,
  'modules:changed': ModuleView,
} as const

/** Events pushed from main to the renderer. Naming: `<domain>:<event>`. */
export const ipcEvents = { ...harnessEvents, ...keptEvents } as const

export type IpcEvent = keyof typeof ipcEvents
export type IpcEventPayload<E extends IpcEvent> = z.output<(typeof ipcEvents)[E]>

export type IpcContract = typeof ipcContract
export type IpcChannel = keyof IpcContract
export type IpcInput<C extends IpcChannel> = z.input<IpcContract[C]['input']>
export type IpcOutput<C extends IpcChannel> = z.output<IpcContract[C]['output']>
export type KeptContract = typeof keptContract
