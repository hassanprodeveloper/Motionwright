import { contextBridge, ipcRenderer } from 'electron'
import type {
  IpcChannel,
  IpcEvent,
  IpcEventPayload,
  IpcInput,
  IpcOutput,
} from '@shared/ipc/contract'
import { createDictationBridge } from './dictation-bridge'

// Type-only import of the contract: preload stays tiny and sandbox-safe. Main validates all payloads.
const api = {
  /** Voice dictation's audio path (spec 057): a MessagePort to the speech process, else `dictation:feed`. */
  dictation: createDictationBridge(ipcRenderer),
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
