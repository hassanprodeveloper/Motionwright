import { describe, expect, it } from 'vitest'
import type { BrandDraft } from '@shared/brand-session'
import { brandSessionContext } from './context'
import { applyEdit } from './draft-ops'
import { proposeKit } from './propose'
import type { ProposeContext } from './propose'

const held: BrandDraft = {
  colors: {},
  fonts: { heading: 'Inter' },
  fontFiles: { heading: 'c1' },
  sources: { 'fonts.heading': 'user' },
}
const ctx = (over: Partial<ProposeContext> = {}): ProposeContext => ({
  draft: held,
  swatches: [],
  site: null,
  userTexts: [],
  knownStyles: [],
  ...over,
})

describe('propose_kit with an uploaded font', () => {
  it('keeps a role that holds an uploaded font and says so', () => {
    const out = proposeKit({ fonts: { heading: 'Georgia', body: 'Georgia' } }, ctx())
    expect(out.ok && out.draft.fonts).toEqual({ heading: 'Inter', body: 'Georgia' })
    expect(out.ok && out.draft.fontFiles).toEqual({ heading: 'c1' })
    expect(out.ok && out.message).toContain('uploaded font')
  })
  it('replaces it when the user asked for that font in the chat', () => {
    const out = proposeKit(
      { fonts: { heading: 'Georgia' } },
      ctx({ userTexts: ['please use Georgia for the heading'] }),
    )
    expect(out.ok && out.draft.fonts.heading).toBe('Georgia')
    expect(out.ok && out.draft.fontFiles?.heading).toBeUndefined()
  })
})

describe('a hand edit with an uploaded font', () => {
  it('typing another family drops the file link of that role only', () => {
    const next = applyEdit(
      { ...held, fontFiles: { heading: 'c1', body: 'c1' } },
      { fonts: { heading: 'Georgia' } },
    )
    expect(next.fontFiles).toEqual({ body: 'c1' })
  })
})

describe('brand session context fonts', () => {
  it('lists the fonts the user added with id, family and category, never a file path', () => {
    const text = brandSessionContext({
      draft: held,
      swatches: [],
      site: null,
      kit: null,
      hasLogo: false,
      researchOn: true,
      decisions: [],
      knownStyles: [],
      fonts: [{ id: 'c1', family: 'Inter', category: 'sans-serif' }],
    })
    expect(text).toContain('Fonts the user added')
    expect(text).toContain('c1: Inter (sans-serif), used for: heading')
    expect(text).toContain('heading: Inter (your file)')
  })
})
