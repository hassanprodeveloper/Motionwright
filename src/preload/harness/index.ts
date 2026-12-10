import { contextBridge, ipcRenderer } from 'electron'
import type { z } from 'zod'
import type { HarnessContract, harnessEvents } from '@shared/ipc/harness/contract'

type Channel = keyof HarnessContract
type Event = keyof typeof harnessEvents

/**
 * The harness preload (spec 050). Replaces `src/preload/index.ts` in Phase 0 step 5 (BUILD-PLAN); same shape, typed
 * on the harness contract. Type-only contract import keeps it tiny and sandbox-safe.
 */
const api = {
  invoke: <C extends Channel>(
    channel: C,
    input?: z.input<HarnessContract[C]['input']>,
  ): Promise<z.output<HarnessContract[C]['output']>> =>
    ipcRenderer.invoke(channel, input) as Promise<z.output<HarnessContract[C]['output']>>,
  on: <E extends Event>(
    event: E,
    listener: (payload: z.output<(typeof harnessEvents)[E]>) => void,
  ): (() => void) => {
    const wrapped = (_e: unknown, payload: z.output<(typeof harnessEvents)[E]>): void =>
      listener(payload)
    ipcRenderer.on(event, wrapped)
    return () => ipcRenderer.off(event, wrapped)
  },
}

export type HarnessApi = typeof api

contextBridge.exposeInMainWorld('api', api)
