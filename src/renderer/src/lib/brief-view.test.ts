import { describe, expect, it } from 'vitest'
import { applyMessage, briefStatus, looksLikeBrief } from './brief-view'

describe('looksLikeBrief', () => {
  it('detects front matter with the motionwright key', () => {
    expect(looksLikeBrief('---\nversion: alpha\nmotionwright: 1\nname: X\n---\n')).toBe(true)
    expect(looksLikeBrief('\n  ---\nmotionwright: 1\n---')).toBe(true)
  })
  it('ignores plain text, other front matter and a key later in the message', () => {
    expect(looksLikeBrief('make it blue')).toBe(false)
    expect(looksLikeBrief('---\nname: X\n---\nbody')).toBe(false)
    expect(looksLikeBrief('please read motionwright: 1 for me')).toBe(false)
    expect(looksLikeBrief('')).toBe(false)
  })
})

describe('briefStatus', () => {
  it('says nothing for empty text', () => {
    expect(briefStatus('', undefined)).toBeUndefined()
    expect(briefStatus('   ', undefined)).toBeUndefined()
  })
  it('shows the summary for a valid brief as a success', () => {
    expect(briefStatus('x', { ok: true, errors: [], summary: 'Reel: 5 colours, 2 fonts' })).toEqual(
      { type: 'success', message: 'Reel: 5 colours, 2 fonts' },
    )
  })
  it('lists which parts failed for an invalid one as an error', () => {
    expect(
      briefStatus('x', { ok: false, errors: ['colors: bad', 'name: missing'], summary: '' }),
    ).toEqual({ type: 'error', message: 'colors: bad; name: missing' })
  })
  it('shows only the first three problems', () => {
    const s = briefStatus('x', { ok: false, errors: ['a', 'b', 'c', 'd'], summary: '' })
    expect(s?.message).toBe('a; b; c; and 1 more')
  })
})

describe('applyMessage', () => {
  it('is a short line that names the brief and carries none of its text', () => {
    const m = applyMessage('Spring Reel', ['Style "x" is not available here.'])
    expect(m).toContain('Spring Reel')
    expect(m).not.toMatch(/[<>]|---/)
  })
})
