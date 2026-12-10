import { describe, expect, it } from 'vitest'
import { classifyFailure, redact } from './failure'

describe('claude-cli failure classification', () => {
  it('AC-7 recognises a lost engine session', () => {
    expect(classifyFailure('No conversation found with session ID: abc').code).toBe('session-lost')
  })

  it('AC-7 recognises usage limits with a plain message', () => {
    const e = classifyFailure('Claude usage limit reached|1700000000')
    expect(e.code).toBe('limit')
    expect(e.message).toMatch(/usage limit/i)
  })

  it('AC-7 recognises sign-in problems', () => {
    expect(classifyFailure('Not logged in · Please run /login').code).toBe('not-ready')
    expect(classifyFailure('Invalid API key').code).toBe('not-ready')
  })

  it('AC-7 reports anything else as failed and never with an empty message', () => {
    expect(classifyFailure('weird')).toEqual({ type: 'error', message: 'weird', code: 'failed' })
    expect(classifyFailure('').message.length).toBeGreaterThan(0)
  })

  it('redacts bearer values, turn tokens and the temp folder (security review L2)', () => {
    const token = 'ab12'.repeat(12)
    const out = redact(
      `Authorization: Bearer ${token} at /var/tmp/x/mcp.json t=${token}`,
      '/Users/me',
      '/var/tmp',
    )
    expect(out).not.toContain(token)
    expect(out).toContain('<tmp>/x/mcp.json')
  })

  it('AC-7 redacts the home folder and e-mail addresses', () => {
    expect(redact('boom in /Users/me/x for a.b@c.io', '/Users/me')).toBe('boom in ~/x for <email>')
  })
})
