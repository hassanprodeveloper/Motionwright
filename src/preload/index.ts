import { contextBridge, ipcRenderer } from 'electron'
import type {
  IpcChannel,
  IpcEvent,
  IpcEventPayload,
  IpcInput,
  IpcOutput,
} from '@shared/ipc/contract'

// Type-only import of the contract: preload stays tiny and sandbox-safe. Main validates all payloads.
const api = {
  invoke: <C extends IpcChannel>(channel: C, input?: IpcInput<C>): Promise<IpcOutput<C>> =>
    ipcRenderer.invoke(channel, input) as Promise<IpcOutput<C>>,
  /** Subscribe to a main-to-renderer event. Returns the unsubscribe function. */
  on: <E extends IpcEvent>(
    event: E,
    listener: (payload: IpcEventPayload<E>) => void,
  ): (() => void) => {
    const wrapped = (_e: unknown, payload: IpcEventPayload<E>): void => listener(payload)
    ipcRenderer.on(event, wrapped)
    return () => ipcRenderer.off(event, wrapped)
  },
}

export type Api = typeof api

contextBridge.exposeInMainWorld('api', api)
