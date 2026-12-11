import { ipcMain } from 'electron'
import type { z } from 'zod'
import { keptContract } from '@shared/ipc/contract'
import type { KeptContract } from '@shared/ipc/contract'
import { registerChannels, type SenderCheck } from './harness/register'

export type KeptChannel = keyof KeptContract

/** Handlers for the domains kept from the old app; TypeScript errors if one is missing. */
export type IpcHandlers = {
  [C in KeptChannel]: (
    input: z.output<KeptContract[C]['input']>,
  ) => z.input<KeptContract[C]['output']> | Promise<z.input<KeptContract[C]['output']>>
}

/** Registers every kept channel; input and output are validated with the contract's Zod schemas. */
export function registerKeptIpc(handlers: IpcHandlers, trusted?: SenderCheck): void {
  registerChannels(ipcMain, keptContract, handlers, trusted)
}
