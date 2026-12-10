import { describe, expect, it } from 'vitest'
import { buildTextMessage, composerView, type ComposerDraft } from './composer'

const logo = { id: 'el1', kind: 'logo' as const, name: 'brand' }
const draft = (text: string, over: Partial<ComposerDraft> = {}): ComposerDraft => ({
  text,
  mentions: [],
  attachmentIds: [],
  ...over,
})

describe('AC-39 composer', () => {
  it('AC-39 builds a trimmed text message, leaving out empty lists', () => {
    expect(buildTextMessage(draft('  hi  '))).toEqual({
      ok: true,
      message: { kind: 'text', text: 'hi' },
    })
  })
  it('AC-39 keeps mentions still in the text and drops deleted ones', () => {
    const other = { id: 'el2', kind: 'image' as const, name: 'photo' }
    const res = buildTextMessage(draft('Use @brand', { mentions: [logo, other] }))
    expect(res).toEqual({
      ok: true,
      message: { kind: 'text', text: 'Use @brand', mentions: [logo] },
    })
  })
  it('AC-39 an empty draft is refused with the schema message', () => {
    expect(buildTextMessage(draft('   '))).toEqual({
      ok: false,
      error: 'Write a message, attach an image or mention an element.',
    })
  })
  it('AC-39 idle: Enter queues (runs now), no Stop or Send now', () => {
    expect(composerView({ isRunning: false, draft: draft('hi') })).toEqual({
      canSend: true,
      enterMode: 'queue',
      showSendNow: false,
      showStop: false,
      placeholder: 'Message the agent',
    })
  })
  it('AC-39 running: Stop, Send now (interrupt) and the working placeholder; never locked', () => {
    expect(composerView({ isRunning: true, draft: draft('next') })).toEqual({
      canSend: true,
      enterMode: 'queue',
      showSendNow: true,
      showStop: true,
      placeholder: 'The agent is working. Write the next message…',
    })
    expect(composerView({ isRunning: true, draft: draft('') }).canSend).toBe(false)
  })
})
