import { describe, expect, it } from 'vitest'
import type { BrandDraft, SiteCues, Swatch } from '@shared/brand-session'
import { proposeKit } from './propose'
import type { ProposeContext } from './propose'

const swatches: Swatch[] = [
  { hex: '#f2532c', share: 0.6, role: 'vivid' },
  { hex: '#3a2e29', share: 0.4, role: 'dark' },
]
const site: SiteCues = {
  siteName: 'Acme',
  host: 'acme.example',
  themeColor: '#123456',
  icons: [],
  fonts: [{ family: 'Geist', source: 'google-fonts', count: 1 }],
  colours: [{ hex: '#0a7d5a', count: 4 }],
}
const empty: BrandDraft = { colors: {}, fonts: {}, sources: {} }
const ctx = (over: Partial<ProposeContext> = {}): ProposeContext => ({
  draft: empty,
  swatches,
  site: null,
  userTexts: [],
  knownStyles: ['clean-corporate'],
  ...over,
})

describe('proposeKit', () => {
  it('accepts colours from the logo, the site, the user and plain greys, and records where each came from', () => {
    const out = proposeKit(
      {
        colors: {
          primary: '#f2532c',
          secondary: '#0a7d5a',
          accent: '#abcdef',
          background: '#ffffff',
          text: '#3a2e29',
        },
      },
      ctx({ site, userTexts: ['my accent is #ABCDEF'] }),
    )
    expect(out.ok).toBe(true)
    if (!out.ok) return
    expect(out.draft.sources).toMatchObject({
      'colors.primary': 'logo',
      'colors.secondary': 'site',
      'colors.accent': 'user',
      'colors.background': 'neutral',
      'colors.text': 'logo',
    })
  })
  it('refuses an invented colour and lists the allowed ones', () => {
    const out = proposeKit({ colors: { primary: '#ff00ff' } }, ctx({ site }))
    expect(out.ok).toBe(false)
    if (out.ok) return
    expect(out.error).toContain('#ff00ff')
    for (const h of ['#f2532c', '#3a2e29', '#0a7d5a', '#123456']) expect(out.error).toContain(h)
    expect(out.error).toMatch(/white, black or a grey/i)
  })
  it('refuses text on background under 4.5 to 1 and names the measured ratio', () => {
    const out = proposeKit({ colors: { background: '#ffffff', text: '#777777' } }, ctx())
    expect(out.ok).toBe(false)
    if (!out.ok) expect(out.error).toMatch(/4\.48/)
  })
  it('checks the pair against the draft too, not only the patch', () => {
    const draft: BrandDraft = { ...empty, colors: { background: '#ffffff' }, sources: {} }
    expect(proposeKit({ colors: { text: '#777777' } }, ctx({ draft })).ok).toBe(false)
    expect(proposeKit({ colors: { text: '#000000' } }, ctx({ draft })).ok).toBe(true)
  })
  it('never lets a colour be labelled description or model', () => {
    const out = proposeKit({ colors: { primary: '#f2532c' } }, ctx())
    if (out.ok)
      for (const [k, v] of Object.entries(out.draft.sources))
        if (k.startsWith('colors.')) expect(['logo', 'site', 'user', 'neutral']).toContain(v)
  })
  it('marks a site font found on site and any other suggested', () => {
    const out = proposeKit({ fonts: { heading: 'geist', body: 'Georgia' } }, ctx({ site }))
    expect(out.ok).toBe(true)
    if (!out.ok) return
    expect(out.draft.fonts).toEqual({ heading: 'Geist', body: 'Georgia' })
    expect(out.draft.sources['fonts.heading']).toBe('site')
    expect(out.draft.sources['fonts.body']).not.toBe('site')
    expect(out.message).toMatch(/Georgia.*installed|installed.*Georgia/i)
  })
  it('keeps what the patch does not touch, and refuses an unknown style', () => {
    const draft: BrandDraft = { ...empty, name: 'Keep', sources: { name: 'user' } }
    const out = proposeKit({ tone: 'warm' }, ctx({ draft }))
    expect(out.ok && out.draft.name).toBe('Keep')
    expect(out.ok && out.draft.sources.name).toBe('user')
    const bad = proposeKit({ style: 'nope' }, ctx())
    expect(bad.ok).toBe(false)
    if (!bad.ok) expect(bad.error).toContain('clean-corporate')
  })
  it('labels a name written by the user as user, one from the site as site', () => {
    expect(proposeKit({ name: 'Acme' }, ctx({ site })).ok && true).toBe(true)
    const a = proposeKit({ name: 'Acme' }, ctx({ site }))
    expect(a.ok && a.draft.sources.name).toBe('site')
    const b = proposeKit({ name: 'Luna' }, ctx({ userTexts: ['call it Luna'] }))
    expect(b.ok && b.draft.sources.name).toBe('user')
  })
})

describe('proposeKit fonts (spec 048, task 7)', () => {
  const installed = { family: 'Arial', state: 'installed' as const }
  const embedded = { family: 'Lora', state: 'embedded' as const, origin: 'catalogue' as const }
  const refused = {
    family: 'Zed',
    state: 'unusable' as const,
    message:
      'Zed is not installed on this computer. Install it, then press Refresh, or add the font file.',
  }

  it('puts a usable font in the draft and tells the model which state it is in', () => {
    const out = proposeKit(
      { fonts: { heading: 'Lora', body: 'Arial' } },
      ctx({ fontChecks: { heading: embedded, body: installed } }),
    )
    expect(out.ok && out.draft.fonts).toEqual({ heading: 'Lora', body: 'Arial' })
    expect(out.ok && out.message).toContain('Lora: included with the kit')
    expect(out.ok && out.message).toContain('Arial: installed on this computer')
  })

  it('refuses an unusable font and leaves the draft alone', () => {
    const out = proposeKit({ fonts: { heading: 'Zed' } }, ctx({ fontChecks: { heading: refused } }))
    expect(out.ok).toBe(false)
    expect(!out.ok && out.error).toContain('Zed: refused. Zed is not installed on this computer')
  })
})
