import { randomUUID } from 'node:crypto'
import type { Activity } from '@shared/blocks-stream'
import type { AgentEvent } from '../agent/port'
import type { ChatLog } from './log'
import { humanLabel, toolDetail, toolLabel } from './tool-labels'

const THROTTLE_MS = 50
const RESULT_MAX = 400

type Open = { id: string; channel: 'text' | 'thinking'; text: string; timer?: NodeJS.Timeout }
type Tool = { id: string; name: string; state: 'running' | 'done' | 'failed' }

/**
 * Turns the agent's streaming events into chat blocks (spec 024): one block per reply, thinking or tool call.
 * Text grows by live patches (screen only, at most one per 50 ms per block, always the whole text so far, so a
 * missed one changes nothing); the start and the final state are saved. `finish` closes whatever is still open,
 * so a stopped or failed turn never leaves a block that looks as if it is still being written.
 */
export function createStreamBlocks(
  log: Pick<ChatLog, 'add' | 'patch' | 'live' | 'status'>,
  id: string,
  queued: () => number = () => 0,
) {
  const open = new Map<string, Open>()
  const tools = new Map<string, Tool>()
  const activity = (a: Omit<Activity, 'queued'>): void =>
    log.status(id, 'thinking', { ...a, queued: queued() })

  const flush = (o: Open): void => {
    clearTimeout(o.timer)
    o.timer = undefined
    log.live(id, o.id, { text: o.text })
  }
  const close = async (key: string): Promise<void> => {
    const o = open.get(key)
    if (!o) return
    open.delete(key)
    clearTimeout(o.timer)
    await log.patch(id, o.id, { text: o.text, streaming: false, endedAt: Date.now() })
  }

  async function handle(e: Exclude<AgentEvent, { type: 'done' | 'error' }>): Promise<void> {
    if (e.type === 'text') {
      await log.add(id, { type: 'text', id: randomUUID(), role: 'agent', text: e.text })
      return
    }
    if (e.type === 'delta') {
      let o = open.get(e.key)
      if (!o) {
        o = { id: randomUUID(), channel: e.channel, text: '' }
        open.set(e.key, o)
        await log.add(
          id,
          e.channel === 'text'
            ? { type: 'text', id: o.id, role: 'agent', text: '', streaming: true }
            : { type: 'thinking', id: o.id, text: '', streaming: true },
        )
        activity({ kind: e.channel === 'text' ? 'writing' : 'thinking' })
      }
      o.text += e.text
      const cur = o
      if (!cur.timer && e.text) cur.timer = setTimeout(() => flush(cur), THROTTLE_MS)
      return
    }
    if (e.type === 'block-end') {
      await close(e.key)
      return
    }
    if (e.type === 'tool-start') {
      const block = randomUUID()
      tools.set(e.id, { id: block, name: e.name, state: 'running' })
      const label = toolLabel(e.name)
      await log.add(id, {
        type: 'tool-call',
        id: block,
        toolUseId: e.id,
        name: e.name.replace(/^mcp__[^_]+(?:_[^_]+)*?__/, ''),
        label,
        state: 'running',
      })
      activity({ kind: 'tool', label })
      return
    }
    if (e.type === 'tool-input') {
      const t = tools.get(e.id)
      const detail = t && toolDetail(e.input)
      if (t && detail)
        await log.patch(id, t.id, {
          detail,
          label: humanLabel(t.name, e.input) ?? toolLabel(t.name),
        })
      return
    }
    if (e.type === 'tool-result') {
      const t = tools.get(e.id)
      if (t) {
        t.state = e.ok ? 'done' : 'failed'
        await log.patch(id, t.id, {
          state: t.state,
          result: e.text.trim().slice(0, RESULT_MAX),
          endedAt: Date.now(),
        })
      }
      activity({ kind: 'thinking' })
      return
    }
    if (e.type === 'retry') {
      activity({ kind: 'retrying', label: `Retrying (${e.attempt} of ${e.max})` })
      return
    }
  }

  async function finish(): Promise<void> {
    for (const key of [...open.keys()]) await close(key)
    for (const t of tools.values())
      if (t.state === 'running')
        await log.patch(id, t.id, {
          state: 'failed',
          result: 'Stopped before it finished.',
          endedAt: Date.now(),
        })
    tools.clear()
  }
  return { handle, finish }
}
