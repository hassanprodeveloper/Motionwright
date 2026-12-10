import { describe, expect, it } from 'vitest'
import type { BrandDraft, Candidate } from '@shared/brand-session'
import { draftFontCss, fontChips, logoCandidates } from './font-chips'
import { sourceLabel } from './brand-session-view'

const font = (id: string, family: string): Candidate => ({
  id,
  kind: 'font',
  file: `${id}.woff2`,
  previewUrl: `app-media://brand-session/s/${id}.woff2`,
  font: { family, category: 'serif', variable: false },
})
const logo: Candidate = {
  id: 'l',
  kind: 'upload',
  file: 'l.png',
  previewUrl: 'app-media://x/l.png',
}
const draft = (family: string): BrandDraft => ({
  colors: {},
  fonts: { heading: family, body: family },
  sources: {},
})

describe('font chips of the draft panel', () => {
  it('keeps font candidates out of the logo grid', () => {
    expect(logoCandidates([logo, font('f1', 'Lora')])).toEqual([logo])
  })
  it('lists each added font with its category and the roles it fills', () => {
    const chips = fontChips([logo, font('f1', 'Lora')], draft('lora'))
    expect(chips).toEqual([
      {
        id: 'f1',
        family: 'Lora',
        category: 'serif',
        roles: ['heading', 'body'],
        url: 'app-media://brand-session/s/f1.woff2',
      },
    ])
    expect(fontChips([font('f1', 'Lora')], draft('Georgia'))[0]?.roles).toEqual([])
  })
  it('makes a font-face for every added font so the sample and the preview show the real file', () => {
    const css = draftFontCss([font('f1', 'Lora')])
    expect(css).toContain('font-family: "Lora"')
    expect(css).toContain('app-media://brand-session/s/f1.woff2')
  })
  it('shows no source badge on a font field: the picker badge says how it will be used', () => {
    expect(sourceLabel('fonts.heading', 'user')).toBe('')
  })
})
