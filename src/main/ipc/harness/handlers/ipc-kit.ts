import { harnessContract } from '@shared/ipc/harness/contract'
import { registerChannels } from '../register'
import type { IpcMainLike, LooseHandlers } from '../register'

type Listener = Parameters<IpcMainLike['handle']>[1]

/**
 * Registers `handlers` through the real validating registry (contract schemas on input and output) on a
 * fake `ipcMain`, and returns `invoke(channel, raw)` like the renderer's call.
 */
export function ipcFor(handlers: LooseHandlers) {
  const listeners = new Map<string, Listener>()
  const contract = Object.fromEntries(
    Object.entries(harnessContract).filter(([channel]) => channel in handlers),
  )
  registerChannels({ handle: (channel, l) => void listeners.set(channel, l) }, contract, handlers)
  return (channel: string, raw?: unknown): Promise<unknown> => {
    const listener = listeners.get(channel)
    if (!listener) throw new Error(`Not registered: ${channel}`)
    return listener({}, raw)
  }
}

export const ID = '3f2b8c1e-5a4d-4e6f-9b7a-1c2d3e4f5a6b'
export const NOW = '2026-12-11T10:00:00.000Z'
