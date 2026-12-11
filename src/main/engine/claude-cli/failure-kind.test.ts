import { describe, expect, it } from 'vitest'
import { classifyFailure } from './failure'

const NOW = Date.parse('2026-12-11T10:00:00.000Z')
const kindOf = (line: string) => classifyFailure(line, NOW).failure

describe('AC-16c temporary failure kinds from real CLI lines', () => {
  it('sorts offline lines', () => {
    for (const line of [
      'API Error: Unable to connect to API (ENOTFOUND)',
      'Error: getaddrinfo ENOTFOUND api.anthropic.com',
      'connect ECONNREFUSED 127.0.0.1:443',
      'API Error: Unable to connect to API (EAI_AGAIN)',
      'TypeError: fetch failed',
    ])
      expect(kindOf(line)).toEqual({ kind: 'offline' })
  })

  it('reads the usage limit reset time in the formats the CLI prints', () => {
    const epoch = Date.parse('2026-12-11T15:00:00.000Z') / 1000
    expect(kindOf(`Claude AI usage limit reached|${epoch}`)).toEqual({
      kind: 'usage-limit',
      resetAt: '2026-12-11T15:00:00.000Z',
    })
    const clock = kindOf('5-hour limit reached ∙ resets 3pm')
    expect(clock?.kind).toBe('usage-limit')
    const at = new Date(clock?.resetAt ?? 0)
    expect(at.getHours()).toBe(15)
    expect(at.getTime()).toBeGreaterThan(NOW)
    expect(kindOf('Usage limit reached. Try again in 2 hours.')).toEqual({
      kind: 'usage-limit',
      resetAt: '2026-12-11T12:00:00.000Z',
    })
  })

  it('has no reset time when the line gives none or a past one', () => {
    expect(kindOf('Claude usage limit reached')).toEqual({ kind: 'usage-limit' })
    expect(kindOf('Claude usage limit reached|1700000000')).toEqual({ kind: 'usage-limit' })
  })

  it('sorts overload, rate limit and crashes as transient', () => {
    for (const line of [
      'API Error: 529 {"type":"error","error":{"type":"overloaded_error","message":"Overloaded"}}',
      'API Error: 429 rate_limit_error: Number of request tokens has exceeded your rate limit',
      'API Error: 503 Service Unavailable',
      'Claude exited with code 1 without an answer.',
      'Error: read ECONNRESET',
    ])
      expect(kindOf(line)).toEqual({ kind: 'transient' })
    expect(classifyFailure('API Error: 529 overloaded_error').message).toMatch(/busy/i)
  })

  it('does not call sign-in, bad input or a missing engine temporary', () => {
    for (const line of [
      'Not logged in · Please run /login',
      'Invalid API key · Please run /login',
      'API Error: 400 invalid_request_error: messages: text content blocks must be non-empty',
      'spawn claude ENOENT',
      'weird',
    ])
      expect(kindOf(line)).toBeUndefined()
  })
})
