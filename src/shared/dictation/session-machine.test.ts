import { describe, expect, it } from 'vitest'
import { createDictationSession, transitionDictationSession } from './session-machine'

describe('dictation session ids', () => {
  it('differ between sessions created with different prefixes', () => {
    const a = transitionDictationSession(createDictationSession('a:'), { type: 'start' })
    const b = transitionDictationSession(createDictationSession('b:'), { type: 'start' })
    expect(a.sessionId).toBe('a:1')
    expect(b.sessionId).toBe('b:1')
  })
  it('keeps the prefix across drops and restarts', () => {
    let s = transitionDictationSession(createDictationSession('p:'), { type: 'start' })
    s = transitionDictationSession(s, { type: 'ended' })
    s = transitionDictationSession(s, { type: 'start' })
    expect(s.sessionId).toBe('p:3')
  })
})
