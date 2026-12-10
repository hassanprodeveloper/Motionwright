import type { z } from 'zod'
import type { UiNavigate } from '@shared/ipc/harness/contract-app-control'
import type { ChatLog } from '../../../harness/ports'

/** `safe` runs at once; `confirm` waits for the user's click. `never` has no tool (see not-for-agent.ts). */
export type Tier = 'safe' | 'confirm'
export type Args = Record<string, unknown>
/** Calls the handler the UI calls for this channel, in process. */
export type Invoke = (channel: string, input: unknown) => Promise<unknown>

export type ActionLogEntry = {
  at: number
  actor: 'agent' | 'user'
  sessionId: string
  tool: string
  action: string
  summary: string
  ok: boolean
  error?: string
}

/** Everything the app tools touch; the composition root supplies the real ones. */
export type AppPorts = {
  invoke: Invoke
  navigate: (target: UiNavigate) => void
  chat: Pick<ChatLog, 'read' | 'patch'>
  log: (entry: ActionLogEntry) => Promise<void>
  now: () => number
}

export type ActionDef = {
  /** The harness channel this action calls (or `ui:navigate`); AC-16 checks every channel is mapped. */
  channel: string
  tier: Tier | ((input: Args) => Tier)
  /** Short argument hint for the tool description, for example `{ id }`. */
  hint?: string
  /** Replaces the channel's own input schema (for example to refuse a field the agent must not set). */
  schema?: z.ZodType
  /** Plain words for the confirmation card, and the line in Activity. */
  say: (input: Args, invoke: Invoke) => string | Promise<string>
  /** Replaces the plain handler call. */
  run?: (input: Args, ports: AppPorts) => Promise<unknown>
}

export type ToolSpec = {
  name: string
  label: string
  summary: string
  description: string
  keywords: string[]
  examples: string[]
  actions: Record<string, ActionDef>
}
