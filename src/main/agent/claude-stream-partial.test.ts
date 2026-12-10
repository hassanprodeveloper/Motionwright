import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { createPartialParser } from './claude-stream-partial'

const line = (o: unknown): string => JSON.stringify(o)
const se = (event: unknown, extra: Record<string, unknown> = {}): string =>
  line({ type: 'stream_event', event, parent_tool_use_id: null, api_message_id: 'msg_1', ...extra })

describe('createPartialParser on a real CLI sample', () => {
  const lines = readFileSync(
    new URL('../../renderer/src/lib/fixtures/chat-samples/partial-text.ndjson', import.meta.url),
    'utf8',
  )
    .trim()
    .split('\n')

  it('streams the text as deltas, closes the block and drops the duplicate assistant text', () => {
    const parse = createPartialParser()
    const events = lines.flatMap((l) => parse(l))
    const deltas = events.filter((e) => e.kind === 'delta')
    expect(deltas.length).toBeGreaterThan(2)
    expect(deltas.map((d) => (d.kind === 'delta' ? d.text : '')).join('')).toContain('391')
    expect(events.some((e) => e.kind === 'text')).toBe(false)
    expect(events.filter((e) => e.kind === 'block-end')).toHaveLength(1)
    expect(events.at(-1)).toMatchObject({ kind: 'result', isError: false })
  })
})

describe('createPartialParser', () => {
  it('keeps an assistant text that was never streamed', () => {
    const parse = createPartialParser()
    const out = parse(
      line({
        type: 'assistant',
        message: { id: 'm9', content: [{ type: 'text', text: 'Hello' }] },
      }),
    )
    expect(out).toEqual([{ kind: 'text', text: 'Hello' }])
  })

  it('reads thinking deltas, even an empty one (hidden thinking)', () => {
    const parse = createPartialParser()
    parse(se({ type: 'content_block_start', index: 0, content_block: { type: 'thinking' } }))
    const out = parse(
      se({
        type: 'content_block_delta',
        index: 0,
        delta: { type: 'thinking_delta', thinking: '' },
      }),
    )
    expect(out).toEqual([{ kind: 'delta', channel: 'thinking', key: 'msg_1:0', text: '' }])
    expect(
      parse(
        se({
          type: 'content_block_delta',
          index: 0,
          delta: { type: 'signature_delta', signature: 'x' },
        }),
      ),
    ).toEqual([])
  })

  it('follows a tool call: start, whole input at the end, result from the user message', () => {
    const parse = createPartialParser()
    expect(
      parse(
        se({
          type: 'content_block_start',
          index: 1,
          content_block: { type: 'tool_use', id: 'toolu_1', name: 'mcp__motionwright__search_web' },
        }),
      ),
    ).toEqual([{ kind: 'tool-start', id: 'toolu_1', name: 'mcp__motionwright__search_web' }])
    for (const part of ['{"query": "ki', 'ne app"}'])
      parse(
        se({
          type: 'content_block_delta',
          index: 1,
          delta: { type: 'input_json_delta', partial_json: part },
        }),
      )
    expect(parse(se({ type: 'content_block_stop', index: 1 }))).toEqual([
      { kind: 'tool-input', id: 'toolu_1', input: { query: 'kine app' } },
    ])
    expect(
      parse(
        line({
          type: 'user',
          parent_tool_use_id: null,
          message: {
            content: [
              {
                type: 'tool_result',
                tool_use_id: 'toolu_1',
                is_error: false,
                content: [{ type: 'text', text: 'Found 8 sources' }],
              },
            ],
          },
        }),
      ),
    ).toEqual([{ kind: 'tool-result', id: 'toolu_1', ok: true, text: 'Found 8 sources' }])
  })

  it('shows nothing for a tool input that was cut off, and ignores subagent events', () => {
    const parse = createPartialParser()
    parse(
      se({
        type: 'content_block_start',
        index: 0,
        content_block: { type: 'tool_use', id: 't', name: 'x' },
      }),
    )
    parse(
      se({
        type: 'content_block_delta',
        index: 0,
        delta: { type: 'input_json_delta', partial_json: '{"a' },
      }),
    )
    expect(parse(se({ type: 'content_block_stop', index: 0 }))).toEqual([])
    expect(
      parse(
        se(
          { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: 'x' } },
          { parent_tool_use_id: 'sub' },
        ),
      ),
    ).toEqual([])
  })

  it('reports an API retry and passes rate limits and results through', () => {
    const parse = createPartialParser()
    expect(
      parse(line({ type: 'system', subtype: 'api_retry', attempt: 2, max_retries: 5 })),
    ).toEqual([{ kind: 'retry', attempt: 2, max: 5 }])
    expect(parse(line({ type: 'result', is_error: true, result: 'boom' }))).toEqual([
      { kind: 'result', isError: true, message: 'boom', sessionId: undefined },
    ])
    expect(parse('not json')).toEqual([])
  })
})
