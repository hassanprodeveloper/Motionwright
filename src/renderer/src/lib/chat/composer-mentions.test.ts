import { describe, expect, it } from 'vitest'
import { buildTextMessage, type ComposerDraft } from './composer'

/** Split from composer.test.ts: needs W7's real `keepMentionsInText` (spec 053), so it stays pending until then. */
const logo = { id: 'el1', kind: 'logo' as const, name: 'brand' }
const draft = (text: string, over: Partial<ComposerDraft> = {}): ComposerDraft => ({
  text,
  mentions: [],
  attachmentIds: [],
  ...over,
})

describe('AC-39 composer mentions', () => {
  it('AC-39 keeps mentions still in the text and drops deleted ones', () => {
    const other = { id: 'el2', kind: 'image' as const, name: 'photo' }
    const res = buildTextMessage(draft('Use @brand', { mentions: [logo, other] }))
    expect(res).toEqual({
      ok: true,
      message: { kind: 'text', text: 'Use @brand', mentions: [logo] },
    })
  })
})
