import { describe, expect, it, vi } from 'vitest'
import type { ImportBatch } from '@shared/assets/library'
import type { ComposerDraft } from './composer'
import { importVoiceover } from './voiceover-import'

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
