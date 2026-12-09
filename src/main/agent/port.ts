import type { ToolName, ToolScope } from '@shared/agent-tools'

export type ToolResult = { ok: true; message: string } | { ok: false; error: string }

/** What the app offers the agent (ADR 0011). The agent can do nothing outside these tools. */
export type ToolHost = {
  call: (name: ToolName | (string & {}), input: unknown) => Promise<ToolResult>
}

export type AgentTurn = {
  /** The user's message, in plain text. */
  prompt: string
  /** Compact state summary built by code; sent on every turn. */
  context: string
  /** Recent chat text, given only when a lost session is rebuilt. */
  transcript?: string
  /** CLI session to continue. Absent for the first turn or after a lost session. */
  sessionId?: string
  /** The generation's folder. The CLI session is keyed to it, so it must stay the same for resume. */
  workingDir: string
  signal: AbortSignal
  tools: ToolHost
  /** Tool and prompt set; a generation by default (spec 012). */
  scope?: ToolScope
}

export type AgentEvent =
  | { type: 'text'; text: string }
  /** A piece of text or thinking as it is written; `key` is the same for every piece of one block (spec 024). */
  | { type: 'delta'; channel: 'text' | 'thinking'; key: string; text: string }
  /** The block with this key is complete. */
  | { type: 'block-end'; key: string }
  | { type: 'tool-start'; id: string; name: string }
  | { type: 'tool-input'; id: string; input: unknown }
  | { type: 'tool-result'; id: string; ok: boolean; text: string }
  | { type: 'retry'; attempt: number; max: number }
  | { type: 'done'; sessionId?: string }
  | {
      type: 'error'
      message: string
      code?: 'cancelled' | 'session-lost' | 'not-ready' | 'limit' | 'failed'
    }

/**
 * Capability (ADR 0003): one agent turn. Every adapter ends a turn with exactly one `done` or `error`,
 * stops promptly when the signal aborts, and never throws.
 */
export type Agent = { runTurn: (turn: AgentTurn) => AsyncIterable<AgentEvent> }
