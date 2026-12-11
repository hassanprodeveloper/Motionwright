import { AssistantLine, Delta, StreamWrapper } from './stream-lines'
import { parseJson, parsePlainLine } from './stream-plain'
import type { ParsedLine, StreamedEvent } from './stream-plain'

export type { LimitsLine, ParsedLine, ResultLine, StreamedEvent } from './stream-plain'

/**
 * Stateful reader for one turn's stdout lines (spec 047 AC-6), `--include-partial-messages` shapes
 * (CLI 2.1.339, sample in `fixtures/partial-text.ndjson`):
 * - `content_block_delta` text/thinking → `delta` keyed `<api_message_id>:<index>`; `content_block_stop` →
 *   `block-end` for text/thinking blocks.
 * - `tool_use` start → `tool-start`; its `input_json_delta`s are joined and emitted once as `tool-input` at
 *   the block stop (nothing when the JSON is cut off).
 * - `user` message `tool_result` → `tool-result` (ok = !is_error, text from string or text parts).
 * - `system/api_retry` → `retry`; `rate_limit_event` → `limits` (five_hour, seven_day); `result` → result.
 * - Events with a `parent_tool_use_id` (subagents) are ignored.
 * - A complete `assistant` message whose id already streamed is dropped; one that never streamed becomes
 *   a `delta` + `block-end` pair so the harness sees one shape.
 * - A line that is not JSON gives nothing.
 */
export const createStreamParser = (): ((line: string) => ParsedLine[]) => {
  const blocks = new Set<string>()
  const inputs = new Map<string, { id: string; json: string }>()
  const streamed = new Set<string>()
  let unstreamed = 0

  const fromStream = (w: StreamWrapper): StreamedEvent[] => {
    const msg = w.api_message_id ?? 'm'
    const key = `${msg}:${w.event.index ?? 0}`
    const e = w.event
    if (e.type === 'content_block_start') {
      const b = e.content_block
      if (b?.type === 'tool_use' && b.id && b.name) {
        inputs.set(key, { id: b.id, json: '' })
        return [{ type: 'tool-start', id: b.id, name: b.name }]
      }
      if (b?.type === 'text' || b?.type === 'thinking') blocks.add(key)
      return []
    }
    if (e.type === 'content_block_delta') {
      const d = Delta.safeParse(e.delta)
      if (!d.success) return []
      streamed.add(msg)
      if (d.data.type === 'text_delta')
        return d.data.text ? [{ type: 'delta', channel: 'text', key, text: d.data.text }] : []
      if (d.data.type === 'thinking_delta')
        return [{ type: 'delta', channel: 'thinking', key, text: d.data.thinking }]
      const cur = inputs.get(key)
      if (cur) cur.json += d.data.partial_json
      return []
    }
    if (e.type === 'content_block_stop') {
      const tool = inputs.get(key)
      if (tool) {
        inputs.delete(key)
        try {
          return [
            { type: 'tool-input', id: tool.id, input: JSON.parse(tool.json || '{}') as unknown },
          ]
        } catch {
          return [] // a cut stream leaves an incomplete input: show nothing
        }
      }
      return blocks.delete(key) ? [{ type: 'block-end', key }] : []
    }
    return []
  }

  const fromAssistant = (a: AssistantLine): StreamedEvent[] => {
    const id = a.message.id
    if (id && streamed.has(id)) return []
    const base = id ?? `unstreamed-${++unstreamed}`
    return a.message.content.flatMap((c, i): StreamedEvent[] => {
      const channel = c.type === 'text' ? 'text' : c.type === 'thinking' ? 'thinking' : undefined
      const text = channel === 'text' ? c.text : c.thinking
      if (!channel || !text?.trim()) return []
      const key = `${base}:${i}`
      return [
        { type: 'delta', channel, key, text },
        { type: 'block-end', key },
      ]
    })
  }

  return (line) => {
    const json = parseJson(line)
    if (json === undefined) return []
    const w = StreamWrapper.safeParse(json)
    if (w.success) return w.data.parent_tool_use_id ? [] : fromStream(w.data)
    const a = AssistantLine.safeParse(json)
    if (a.success) return a.data.parent_tool_use_id ? [] : fromAssistant(a.data)
    return parsePlainLine(json) ?? []
  }
}
