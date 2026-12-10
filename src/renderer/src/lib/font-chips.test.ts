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
const draft = (fontFiles: BrandDraft['fontFiles']): BrandDraft => ({
  colors: {},
  fonts: { heading: 'Lora', body: 'Lora' },
  fontFiles,
  sources: {},
})

describe('font chips of the draft panel', () => {
  it('keeps font candidates out of the logo grid', () => {
    expect(logoCandidates([logo, font('f1', 'Lora')])).toEqual([logo])
  })
  it('lists each added font with its category and the roles it fills', () => {
    const chips = fontChips([logo, font('f1', 'Lora')], draft({ heading: 'f1', body: 'f1' }))
    expect(chips).toEqual([
      {
        id: 'f1',
        family: 'Lora',
        category: 'serif',
        roles: ['heading', 'body'],
        url: 'app-media://brand-session/s/f1.woff2',
      },
    ])
    expect(fontChips([font('f1', 'Lora')], draft(undefined))[0]?.roles).toEqual([])
  })
  it('makes a font-face for every added font so the sample and the preview show the real file', () => {
    const css = draftFontCss([font('f1', 'Lora')])
    expect(css).toContain('font-family: "Lora"')
    expect(css).toContain('app-media://brand-session/s/f1.woff2')
  })
  it('labels a role that holds an uploaded file "Your file"', () => {
    expect(sourceLabel('fonts.heading', 'user', true)).toBe('Your file')
    expect(sourceLabel('fonts.heading', 'user')).toBe('Typed by you')
  })
})
