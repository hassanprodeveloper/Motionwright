import { ipcMain } from 'electron'
import { ipcContract } from '@shared/ipc/contract'
import type { IpcChannel, IpcInput, IpcOutput } from '@shared/ipc/contract'

export type IpcHandlers = {
  [C in IpcChannel]: (input: IpcInput<C>) => IpcOutput<C> | Promise<IpcOutput<C>>
}

/** Registers every contract channel; input and output are validated with the contract's Zod schemas. */
export function registerIpc(handlers: IpcHandlers): void {
  for (const channel of Object.keys(ipcContract) as IpcChannel[]) {
    const { input, output } = ipcContract[channel]
    const handler = handlers[channel] as (arg: unknown) => unknown
    ipcMain.handle(channel, async (_event, raw: unknown) =>
      output.parse(await handler(input.parse(raw))),
    )
  }
}
