import type { EngineEvent } from '@shared/engine'
import type { Activity } from '@shared/blocks-stream'
import type { ChatLog } from '../ports'
import type { ToolLabeler } from './tool-label'
import { notImplemented } from '../not-implemented'

/** Longest tool result line kept on a tool-call block. */
export const TOOL_RESULT_MAX = 400

export type StreamBlocksDeps = {
  sessionId: string
  chat: Pick<ChatLog, 'add' | 'patch'>
  /** Pushes the live activity line (status `working`). */
  activity: (activity: Omit<Activity, 'queued'>) => void
  label: ToolLabeler
  now: () => number
  newId: () => string
  throttleMs: number
}

export type StreamBlocks = {
  handle: (event: Exclude<EngineEvent, { type: 'done' | 'error' }>) => Promise<void>
  /** Closes open text/thinking blocks (saved, `streaming: false`) and fails still-running tool calls. */
  finish: () => Promise<void>
}

/**
 * Engine events → chat blocks (spec 047 AC-18, spec 024 shapes). First `delta` of a key adds a saved
 * `text` (agent) or `thinking` block with `streaming: true`; more deltas send `transient` patches (screen
 * only) with the whole text so far (at most one per `throttleMs`); `block-end` saves `{ text, streaming: false,
 * endedAt }`. `tool-start` adds a `tool-call` block (`running`, name without `mcp__<server>__`), `tool-input`
 * saves `{ detail, label }`, `tool-result` saves `{ state: done|failed, result (≤ 400 chars), endedAt }`.
 * `retry` sets activity `retrying` "Retrying (2 of 5)".
 */
export const createStreamBlocks: (deps: StreamBlocksDeps) => StreamBlocks = () =>
  notImplemented('createStreamBlocks')
