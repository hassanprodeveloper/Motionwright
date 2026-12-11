import { describe, expect, it } from 'vitest'
import { FirstMessage } from './contract-sessions'

describe('spec 050 AC-4 FirstMessage', () => {
  it('accepts text and mentions only: no attachments, no other kinds, not empty', () => {
    expect(FirstMessage.safeParse({ kind: 'text', text: 'hi' }).success).toBe(true)
    const mention = { id: 'e1', kind: 'logo', name: 'brand' }
    expect(FirstMessage.safeParse({ kind: 'text', text: '', mentions: [mention] }).success).toBe(
      true,
    )
    expect(
      FirstMessage.safeParse({ kind: 'text', text: 'hi', attachments: [crypto.randomUUID()] })
        .success,
    ).toBe(false)
    expect(
      FirstMessage.safeParse({ kind: 'plan-decision', planId: 'p', decision: 'approved' }).success,
    ).toBe(false)
    expect(FirstMessage.safeParse({ kind: 'text', text: '  ' }).success).toBe(false)
  })
})
