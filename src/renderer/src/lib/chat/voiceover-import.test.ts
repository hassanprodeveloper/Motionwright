import { describe, expect, it, vi } from 'vitest'
import type { ImportBatch } from '@shared/assets/library'
import type { ComposerDraft } from './composer'
import { dropVoiceover, importVoiceover } from './voiceover-import'

const draft: ComposerDraft = { text: '', mentions: [], attachmentIds: [] }
const batch = (b: Partial<ImportBatch>): ImportBatch => ({ added: [], rejected: [], ...b })

describe('spec 064 importVoiceover', () => {
  it('opens the voice file dialog and mentions the imported element', async () => {
    const pick = vi.fn(() =>
      Promise.resolve(
        batch({
          added: [{ id: 'v1', kind: 'voice', name: 'Intro' } as ImportBatch['added'][number]],
        }),
      ),
    )
    const r = await importVoiceover(draft, pick)
    expect(pick).toHaveBeenCalledWith({ kind: 'voice' })
    expect(r.draft.mentions.map((m) => m.name)).toEqual(['Intro'])
  })
  it('turns a failed import into a problem and keeps the draft', async () => {
    const r = await importVoiceover(draft, () => Promise.reject(new Error('disk full')))
    expect(r.draft).toEqual(draft)
    expect(r.problem).toContain('disk full')
  })
})

describe('spec 064 dropVoiceover', () => {
  const file = (name: string): { name: string; data: Uint8Array<ArrayBuffer> } => ({
    name,
    data: new Uint8Array(new ArrayBuffer(1)),
  })
  it('imports the first dropped file as a voice through elements:add', async () => {
    const add = vi.fn(() =>
      Promise.resolve(
        batch({
          added: [{ id: 'v1', kind: 'voice', name: 'take' } as ImportBatch['added'][number]],
        }),
      ),
    )
    const r = await dropVoiceover(draft, [file('take.mp3'), file('b.mp3')], add)
    expect(add).toHaveBeenCalledWith({
      kind: 'voice',
      name: 'take.mp3',
      data: expect.any(Uint8Array),
    })
    expect(add).toHaveBeenCalledTimes(1)
    expect(r.draft.mentions.map((m) => m.id)).toEqual(['v1'])
    expect(r.problem).toBe('One voiceover per message: using "take.mp3".')
  })
  it('shows the importer refusal for a file that is not audio and changes nothing', async () => {
    const add = () =>
      Promise.resolve(
        batch({ rejected: [{ name: 'a.png', reason: '"a.png" is not a voice. Use mp3, wav.' }] }),
      )
    const r = await dropVoiceover(draft, [file('a.png')], add)
    expect(r.draft).toEqual(draft)
    expect(r.problem).toBe('a.png: "a.png" is not a voice. Use mp3, wav.')
  })
  it('does nothing for an empty drop', async () => {
    const add = vi.fn()
    const r = await dropVoiceover(draft, [], add)
    expect(add).not.toHaveBeenCalled()
    expect(r.draft).toEqual(draft)
  })
})
