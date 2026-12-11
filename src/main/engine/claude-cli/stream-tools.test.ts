import { describe, expect, it } from 'vitest'
import { createStreamParser } from './stream'

const line = (o: unknown): string => JSON.stringify(o)
const se = (event: unknown, extra: Record<string, unknown> = {}): string =>
  line({ type: 'stream_event', event, parent_tool_use_id: null, api_message_id: 'msg_1', ...extra })

describe('claude-cli stream parser: tools', () => {
  it('AC-6 follows a tool call: start, whole input at the stop, result from the user message', () => {
    const parse = createStreamParser()
    expect(
      parse(
        se({
          type: 'content_block_start',
          index: 1,
          content_block: { type: 'tool_use', id: 'toolu_1', name: 'mcp__motionwright__tools_find' },
        }),
      ),
    ).toEqual([{ type: 'tool-start', id: 'toolu_1', name: 'mcp__motionwright__tools_find' }])
    for (const part of ['{"query": "thumb', 'nail"}'])
      parse(
        se({
          type: 'content_block_delta',
          index: 1,
          delta: { type: 'input_json_delta', partial_json: part },
        }),
      )
    expect(parse(se({ type: 'content_block_stop', index: 1 }))).toEqual([
      { type: 'tool-input', id: 'toolu_1', input: { query: 'thumbnail' } },
    ])
    const result = line({
      type: 'user',
      parent_tool_use_id: null,
      message: {
        content: [
          {
            type: 'tool_result',
            tool_use_id: 'toolu_1',
            is_error: true,
            content: [{ type: 'text', text: 'No match' }],
          },
        ],
      },
    })
    expect(parse(result)).toEqual([
      { type: 'tool-result', id: 'toolu_1', ok: false, text: 'No match' },
    ])
  })

  it('AC-6 shows nothing for a cut-off tool input and ignores subagent events', () => {
    const parse = createStreamParser()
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
})
