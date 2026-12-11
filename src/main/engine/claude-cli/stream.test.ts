import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { createStreamParser } from './stream'

const line = (o: unknown): string => JSON.stringify(o)
const se = (event: unknown, extra: Record<string, unknown> = {}): string =>
  line({ type: 'stream_event', event, parent_tool_use_id: null, api_message_id: 'msg_1', ...extra })
const sample = readFileSync(new URL('./fixtures/partial-text.ndjson', import.meta.url), 'utf8')
  .trim()
  .split('\n')

describe('claude-cli stream parser', () => {
  it('AC-6 streams a real CLI sample as deltas, one block-end, no duplicate text, then the result', () => {
    const parse = createStreamParser()
    const out = sample.flatMap((l) => parse(l))
    const deltas = out.flatMap((e) => (e.type === 'delta' ? [e] : []))
    expect(deltas.length).toBeGreaterThan(2)
    expect(deltas.map((d) => d.text).join('')).toContain('391')
    expect(new Set(deltas.map((d) => d.key)).size).toBe(1)
    expect(out.filter((e) => e.type === 'block-end')).toHaveLength(1)
    expect(out.at(-1)).toMatchObject({ type: 'result', isError: false })
  })

  it('AC-6 turns an assistant text that never streamed into one delta and its block-end', () => {
    const parse = createStreamParser()
    const out = parse(
      line({
        type: 'assistant',
        message: { id: 'm9', content: [{ type: 'text', text: 'Hello' }] },
      }),
    )
    expect(out).toHaveLength(2)
    expect(out[0]).toMatchObject({ type: 'delta', channel: 'text', text: 'Hello' })
    expect(out[1]).toEqual({ type: 'block-end', key: (out[0] as { key: string }).key })
  })

  it('AC-6 reads thinking deltas keyed by message and index, even empty ones', () => {
    const parse = createStreamParser()
    parse(se({ type: 'content_block_start', index: 0, content_block: { type: 'thinking' } }))
    expect(
      parse(
        se({
          type: 'content_block_delta',
          index: 0,
          delta: { type: 'thinking_delta', thinking: '' },
        }),
      ),
    ).toEqual([{ type: 'delta', channel: 'thinking', key: 'msg_1:0', text: '' }])
    expect(
      parse(
        se({
          type: 'content_block_delta',
          index: 0,
          delta: { type: 'signature_delta', signature: 'x' },
        }),
      ),
    ).toEqual([])
    expect(parse(se({ type: 'content_block_stop', index: 0 }))).toEqual([
      { type: 'block-end', key: 'msg_1:0' },
    ])
  })

  it('AC-6 reports retries and rate-limit windows, and ignores lines that are not json', () => {
    const parse = createStreamParser()
    expect(
      parse(line({ type: 'system', subtype: 'api_retry', attempt: 2, max_retries: 5 })),
    ).toEqual([{ type: 'retry', attempt: 2, max: 5 }])
    expect(
      parse(
        line({
          type: 'rate_limit_event',
          rate_limit_info: { unifiedWindows: { five_hour: { utilization: 0.5, resetsAt: 100 } } },
        }),
      ),
    ).toEqual([{ type: 'limits', windows: [{ id: 'five_hour', utilization: 0.5, resetsAt: 100 }] }])
    expect(parse('not json')).toEqual([])
  })

  it('AC-7 reads the result with session id, error text and token usage', () => {
    const parse = createStreamParser()
    expect(
      parse(
        line({
          type: 'result',
          is_error: false,
          result: 'OK',
          session_id: 's1',
          usage: { input_tokens: 10, output_tokens: 5, cache_read_input_tokens: 3 },
        }),
      ),
    ).toEqual([
      {
        type: 'result',
        isError: false,
        message: 'OK',
        sessionId: 's1',
        usage: { inputTokens: 10, outputTokens: 5, cachedTokens: 3 },
      },
    ])
    expect(
      parse(line({ type: 'result', is_error: true, result: 'x', errors: ['a', 'b'] }))[0],
    ).toMatchObject({ isError: true, message: 'a\nb' })
  })
})
