import { describe, expect, it } from 'vitest'
import { parseStreamLine } from './claude-stream'

const line = (o: unknown): string => JSON.stringify(o)

describe('parseStreamLine', () => {
  it('extracts agent text from assistant messages and ignores tool_use blocks', () => {
    const e = parseStreamLine(
      line({
        type: 'assistant',
        session_id: 's',
        message: {
          content: [
            { type: 'text', text: 'Hello' },
            { type: 'tool_use', name: 'x' },
            { type: 'text', text: ' there' },
          ],
        },
      }),
    )
    expect(e).toEqual({ kind: 'text', text: 'Hello there' })
  })
  it('ignores assistant messages with no text', () => {
    expect(
      parseStreamLine(line({ type: 'assistant', message: { content: [{ type: 'tool_use' }] } })),
    ).toBeUndefined()
  })
  it('reads a successful result with its session id', () => {
    expect(
      parseStreamLine(
        line({
          type: 'result',
          subtype: 'success',
          is_error: false,
          result: 'OK',
          session_id: 's1',
        }),
      ),
    ).toEqual({ kind: 'result', isError: false, message: 'OK', sessionId: 's1' })
  })
  it('reads an error result, using the errors list when present', () => {
    const e = parseStreamLine(
      line({
        type: 'result',
        subtype: 'error_during_execution',
        is_error: true,
        errors: ['No conversation found with session ID: x'],
      }),
    )
    expect(e).toMatchObject({
      kind: 'result',
      isError: true,
      message: 'No conversation found with session ID: x',
    })
  })
  it('ignores system, rate limit and non-JSON lines', () => {
    expect(parseStreamLine(line({ type: 'system', subtype: 'init' }))).toBeUndefined()
    expect(parseStreamLine(line({ type: 'rate_limit_event' }))).toBeUndefined()
    expect(parseStreamLine('not json')).toBeUndefined()
    expect(parseStreamLine('')).toBeUndefined()
  })

  it('reads the five-hour and seven-day windows of a rate limit event', () => {
    const e = parseStreamLine(
      line({
        type: 'rate_limit_event',
        rate_limit_info: {
          status: 'allowed',
          unifiedWindows: {
            five_hour: { utilization: 0.01, resetsAt: 1796817000, status: 'allowed' },
            seven_day: { utilization: 0.19, resetsAt: 1797249600, status: 'allowed' },
            other: { utilization: 0.5, resetsAt: 1, status: 'allowed' },
          },
        },
      }),
    )
    expect(e).toEqual({
      kind: 'limits',
      windows: [
        { id: 'five_hour', utilization: 0.01, resetsAt: 1796817000 },
        { id: 'seven_day', utilization: 0.19, resetsAt: 1797249600 },
      ],
    })
  })
})
