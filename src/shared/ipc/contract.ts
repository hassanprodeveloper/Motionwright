import { z } from 'zod'
import { ClaudeStatus } from '../claude'
import { Settings } from '../settings'

/**
 * Single source of truth for every IPC channel.
 * Add a channel here first; main handlers, preload and renderer types all derive from it.
 * Channel naming: `<domain>:<action>` (e.g. `app:getInfo`).
 */
export const ipcContract = {
  'app:getInfo': {
    input: z.void(),
    output: z.object({ name: z.string(), version: z.string(), platform: z.string() }),
  },
  'app:ping': {
    input: z.object({ message: z.string().min(1) }),
    output: z.object({ reply: z.string() }),
  },
  'claude:status': { input: z.void(), output: ClaudeStatus },
  'claude:recheck': { input: z.void(), output: ClaudeStatus },
  'claude:login': { input: z.void(), output: ClaudeStatus },
  'settings:get': { input: z.void(), output: Settings },
} as const

/** Events pushed from main to the renderer. Naming: `<domain>:<event>`. */
export const ipcEvents = {
  'claude:statusChanged': ClaudeStatus,
} as const

export type IpcEvent = keyof typeof ipcEvents
export type IpcEventPayload<E extends IpcEvent> = z.output<(typeof ipcEvents)[E]>

export type IpcContract = typeof ipcContract
export type IpcChannel = keyof IpcContract
export type IpcInput<C extends IpcChannel> = z.input<IpcContract[C]['input']>
export type IpcOutput<C extends IpcChannel> = z.output<IpcContract[C]['output']>
