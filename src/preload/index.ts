import { contextBridge, ipcRenderer } from 'electron'
import type { IpcChannel, IpcInput, IpcOutput } from '@shared/ipc/contract'

// Type-only import of the contract: preload stays tiny and sandbox-safe. Main validates all payloads.
const api = {
  invoke: <C extends IpcChannel>(channel: C, input?: IpcInput<C>): Promise<IpcOutput<C>> =>
    ipcRenderer.invoke(channel, input) as Promise<IpcOutput<C>>,
}

export type Api = typeof api

contextBridge.exposeInMainWorld('api', api)
