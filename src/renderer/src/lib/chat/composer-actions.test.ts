import { describe, expect, it } from 'vitest'
import type { AttachBatch } from '@shared/attachments'
import type { Element } from '@shared/elements'
import type { ComposerDraft } from './composer'
import { withMention, withPicked } from './composer-actions'

const draft: ComposerDraft = { text: 'Use', mentions: [], attachmentIds: [] }
const ref = (id: string): AttachBatch['added'][number] =>
  ({ id, name: `${id}.png` }) as AttachBatch['added'][number]

describe('AC-5 composer actions', () => {
  it('adds picked attachment ids to the draft', () => {
    const r = withPicked(draft, { added: [ref('a'), ref('b')], rejected: [] })
    expect(r.draft.attachmentIds).toEqual(['a', 'b'])
    expect(r.problem).toBeUndefined()
  })
  it('reports a rejected file with its reason', () => {
    const r = withPicked(draft, {
      added: [],
      rejected: [{ name: 'x.bmp', reason: 'not an image' }],
    })
    expect(r.problem).toBe('x.bmp: not an image')
  })
  it('keeps at most five images per message', () => {
    const full = { ...draft, attachmentIds: ['1', '2', '3', '4'] }
    const r = withPicked(full, { added: [ref('a'), ref('b')], rejected: [] })
    expect(r.draft.attachmentIds).toHaveLength(5)
    expect(r.problem).toContain('5')
  })
  it('puts @name in the text and keeps the mention', () => {
    const el = { id: 'e1', kind: 'logo', name: 'Acme' } as Element
    const r = withMention(draft, el)
    expect(r.text).toBe('Use @Acme ')
    expect(r.mentions.map((m) => m.name)).toEqual(['Acme'])
  })
})
