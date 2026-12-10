import type { EngineEvent } from '@shared/engine'
import type { Activity } from '@shared/blocks-stream'
import type { ChatLog } from '../ports'
import type { ToolLabeler } from './tool-label'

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

type Open = { id: string; text: string; timer?: NodeJS.Timeout }
type Tool = { id: string; name: string; state: 'running' | 'done' | 'failed' }

/** Tool name without the `mcp__<server>__` prefix. */
const bareName = (name: string): string => name.replace(/^mcp__.+?__/, '')

/**
 * Engine events → chat blocks (spec 047 AC-18, spec 024 shapes). First `delta` of a key adds a saved
 * `text` (agent) or `thinking` block with `streaming: true`; more deltas send `transient` patches (screen
 * only) with the whole text so far (at most one per `throttleMs`); `block-end` saves `{ text, streaming: false,
 * endedAt }`. `tool-start` adds a `tool-call` block (`running`, name without `mcp__<server>__`), `tool-input`
 * saves `{ detail, label }`, `tool-result` saves `{ state: done|failed, result (≤ 400 chars), endedAt }`.
 * `retry` sets activity `retrying` "Retrying (2 of 5)".
 */
export const createStreamBlocks = (deps: StreamBlocksDeps): StreamBlocks => {
  const { sessionId, chat, activity } = deps
  const open = new Map<string, Open>()
  const tools = new Map<string, Tool>()
  // A label must never break a turn: fall back to the bare tool name.
  const labelOf = (name: string, input?: unknown): { label: string; detail?: string } => {
    try {
      return deps.label(name, input)
    } catch {
      return { label: bareName(name) }
    }
  }

  const flush = (o: Open): void => {
    o.timer = undefined
    void chat.patch(sessionId, o.id, { text: o.text }, { transient: true }).catch(() => undefined)
  }
  const close = async (key: string): Promise<void> => {
    const o = open.get(key)
    if (!o) return
    open.delete(key)
    clearTimeout(o.timer)
    await chat.patch(sessionId, o.id, { text: o.text, streaming: false, endedAt: deps.now() })
  }

  const delta = async (e: Extract<EngineEvent, { type: 'delta' }>): Promise<void> => {
    let o = open.get(e.key)
    if (!o) {
      o = { id: deps.newId(), text: '' }
      open.set(e.key, o)
      const at = deps.now()
      await chat.add(
        sessionId,
        e.channel === 'text'
          ? { type: 'text', at, id: o.id, role: 'agent', text: '', streaming: true }
          : { type: 'thinking', at, id: o.id, text: '', streaming: true },
      )
      activity({ kind: e.channel === 'text' ? 'writing' : 'thinking' })
    }
    o.text += e.text
    const cur = o
    if (!cur.timer && e.text) cur.timer = setTimeout(() => flush(cur), deps.throttleMs)
  }

  const toolStart = async (e: Extract<EngineEvent, { type: 'tool-start' }>): Promise<void> => {
    const id = deps.newId()
    tools.set(e.id, { id, name: e.name, state: 'running' })
    const { label } = labelOf(e.name)
    await chat.add(sessionId, {
      type: 'tool-call',
      at: deps.now(),
      id,
      toolUseId: e.id,
      name: bareName(e.name),
      label,
      state: 'running',
    })
    activity({ kind: 'tool', label })
  }

  async function handle(e: Exclude<EngineEvent, { type: 'done' | 'error' }>): Promise<void> {
    if (e.type === 'delta') return delta(e)
    if (e.type === 'block-end') return close(e.key)
    if (e.type === 'tool-start') return toolStart(e)
    if (e.type === 'tool-input') {
      const t = tools.get(e.id)
      if (!t) return
      const { label, detail } = labelOf(t.name, e.input)
      await chat.patch(sessionId, t.id, detail === undefined ? { label } : { label, detail })
      return
    }
    if (e.type === 'tool-result') {
      const t = tools.get(e.id)
      if (t) {
        t.state = e.ok ? 'done' : 'failed'
        const result = e.text.trim().slice(0, TOOL_RESULT_MAX)
        await chat.patch(sessionId, t.id, { state: t.state, result, endedAt: deps.now() })
      }
      activity({ kind: 'thinking' })
      return
    }
    activity({ kind: 'retrying', label: `Retrying (${e.attempt} of ${e.max})` })
  }

  async function finish(): Promise<void> {
    for (const key of [...open.keys()]) await close(key)
    for (const t of tools.values())
      if (t.state === 'running') {
        t.state = 'failed'
        const patch = {
          state: 'failed',
          result: 'Stopped before it finished.',
          endedAt: deps.now(),
        }
        await chat.patch(sessionId, t.id, patch)
      }
  }
  return { handle, finish }
}
