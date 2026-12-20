import { describe, expect, it } from 'vitest'
import type { AttachBatch } from '@shared/attachments'
import type { Element } from '@shared/elements'
import type { ImportBatch } from '@shared/assets/library'
import type { ComposerDraft } from './composer'
import { withMention, withPicked, withVoiceImport } from './composer-actions'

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

describe('spec 064 voiceover import', () => {
  const voice = (id: string, name: string): ImportBatch['added'][number] =>
    ({ id, kind: 'voice', name, url: 'u', bytes: 1, seconds: 12 }) as ImportBatch['added'][number]

  it('adds the imported file as an @mention of a voice element', () => {
    const r = withVoiceImport(draft, { added: [voice('v1', 'Intro')], rejected: [] })
    expect(r.draft.text).toBe('Use @Intro ')
    expect(r.draft.mentions).toEqual([{ id: 'v1', kind: 'voice', name: 'Intro' }])
    expect(r.problem).toBeUndefined()
  })
  it('keeps the draft and reports the importer reason when the file is refused', () => {
    const r = withVoiceImport(draft, {
      added: [],
      rejected: [{ name: 'a.txt', reason: '"a.txt" is not a voice. Use mp3, wav.' }],
    })
    expect(r.draft).toEqual(draft)
    expect(r.problem).toBe('a.txt: "a.txt" is not a voice. Use mp3, wav.')
  })
  it('does nothing when the dialog was cancelled', () => {
    const r = withVoiceImport(draft, { added: [], rejected: [] })
    expect(r.draft).toEqual(draft)
    expect(r.problem).toBeUndefined()
  })
  it('uses only the first file when several come back, and says so', () => {
    const r = withVoiceImport(draft, {
      added: [voice('v1', 'One'), voice('v2', 'Two')],
      rejected: [],
    })
    expect(r.draft.mentions.map((m) => m.id)).toEqual(['v1'])
    expect(r.problem).toBe('One voiceover per message: using "One".')
  })
  it('refuses a second voiceover in the same message', () => {
    const has = { ...draft, mentions: [{ id: 'v0', kind: 'voice', name: 'Old' }] } as ComposerDraft
    const r = withVoiceImport(has, { added: [voice('v1', 'New')], rejected: [] })
    expect(r.draft).toEqual(has)
    expect(r.problem).toBe('One voiceover per message: remove "Old" first.')
  })
})
