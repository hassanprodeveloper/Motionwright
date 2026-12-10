import { z } from 'zod'
import { parseStreamLine } from './claude-stream'
import type { StreamEvent } from './claude-stream'

/** What `--include-partial-messages` adds (shapes checked on CLI 2.1.339, samples in src/renderer/src/lib/fixtures/chat-samples). */
export type PartialEvent =
  | { kind: 'delta'; channel: 'text' | 'thinking'; key: string; text: string }
  | { kind: 'block-end'; key: string }
  | { kind: 'tool-start'; id: string; name: string }
  | { kind: 'tool-input'; id: string; input: unknown }
  | { kind: 'tool-result'; id: string; ok: boolean; text: string }
  | { kind: 'retry'; attempt: number; max: number }

const Delta = z.union([
  z.object({ type: z.literal('text_delta'), text: z.string() }),
  z.object({ type: z.literal('thinking_delta'), thinking: z.string() }),
  z.object({ type: z.literal('input_json_delta'), partial_json: z.string() }),
])
const Inner = z.object({
  type: z.string(),
  index: z.number().optional(),
  content_block: z
    .object({ type: z.string(), id: z.string().optional(), name: z.string().optional() })
    .optional(),
  delta: z.unknown().optional(),
})
const Wrapper = z.object({
  type: z.literal('stream_event'),
  event: Inner,
  api_message_id: z.string().optional(),
  parent_tool_use_id: z.string().nullish(),
})
const Retry = z.object({
  type: z.literal('system'),
  subtype: z.literal('api_retry'),
  attempt: z.number(),
  max_retries: z.number(),
})
const ToolResultBlock = z.object({
  type: z.literal('tool_result'),
  tool_use_id: z.string(),
  is_error: z.boolean().optional(),
  content: z.unknown().optional(),
})
const UserMsg = z.object({
  type: z.literal('user'),
  parent_tool_use_id: z.string().nullish(),
  message: z.object({ content: z.unknown() }),
})

const textOf = (content: unknown): string =>
  typeof content === 'string'
    ? content
    : Array.isArray(content)
      ? content
          .flatMap((c: unknown) => {
            const t = z.object({ text: z.string() }).safeParse(c)
            return t.success ? [t.data.text] : []
          })
          .join(' ')
      : ''

/**
 * Stateful line reader for one turn: partial text, thinking and tool events, plus everything the plain
 * parser knows. A complete `assistant` message of a message that already streamed is dropped (no double text).
 */
export function createPartialParser() {
  const kinds = new Map<string, 'text' | 'thinking' | 'tool_use'>()
  const inputs = new Map<string, { id: string; json: string }>()
  const streamed = new Set<string>()
  return (line: string): (StreamEvent | PartialEvent)[] => {
    let json: unknown
    try {
      json = JSON.parse(line)
    } catch {
      return []
    }
    const retry = Retry.safeParse(json)
    if (retry.success)
      return [{ kind: 'retry', attempt: retry.data.attempt, max: retry.data.max_retries }]
    const w = Wrapper.safeParse(json)
    if (w.success) return w.data.parent_tool_use_id ? [] : fromStream(w.data)
    const u = UserMsg.safeParse(json)
    if (u.success && Array.isArray(u.data.message.content))
      return u.data.message.content.flatMap((c: unknown) => {
        const r = ToolResultBlock.safeParse(c)
        return r.success
          ? [
              {
                kind: 'tool-result' as const,
                id: r.data.tool_use_id,
                ok: !r.data.is_error,
                text: textOf(r.data.content),
              },
            ]
          : []
      })
    const a = z
      .object({ type: z.literal('assistant'), message: z.object({ id: z.string().optional() }) })
      .safeParse(json)
    if (a.success && a.data.message.id && streamed.has(a.data.message.id)) return []
    const plain = parseStreamLine(line)
    return plain ? [plain] : []
  }

  function fromStream(w: z.infer<typeof Wrapper>): PartialEvent[] {
    const msg = w.api_message_id ?? 'm'
    const key = `${msg}:${w.event.index ?? 0}`
    const e = w.event
    if (e.type === 'content_block_start') {
      const b = e.content_block
      if (b?.type === 'tool_use' && b.id && b.name) {
        kinds.set(key, 'tool_use')
        inputs.set(key, { id: b.id, json: '' })
        return [{ kind: 'tool-start', id: b.id, name: b.name }]
      }
      if (b?.type === 'text' || b?.type === 'thinking') kinds.set(key, b.type)
      return []
    }
    if (e.type === 'content_block_delta') {
      const d = Delta.safeParse(e.delta)
      if (!d.success) return []
      streamed.add(msg)
      if (d.data.type === 'text_delta' && d.data.text)
        return [{ kind: 'delta', channel: 'text', key, text: d.data.text }]
      if (d.data.type === 'thinking_delta')
        return [{ kind: 'delta', channel: 'thinking', key, text: d.data.thinking }]
      if (d.data.type === 'input_json_delta') {
        const cur = inputs.get(key)
        if (cur) cur.json += d.data.partial_json
      }
      return []
    }
    if (e.type === 'content_block_stop') {
      const tool = inputs.get(key)
      if (tool) {
        inputs.delete(key)
        try {
          return [
            { kind: 'tool-input', id: tool.id, input: JSON.parse(tool.json || '{}') as unknown },
          ]
        } catch {
          return [] // a cut stream leaves an incomplete input: show nothing
        }
      }
      return kinds.has(key) ? [{ kind: 'block-end', key }] : []
    }
    return []
  }
}
