import { describe, expect, it } from 'vitest'
import { SuggestPaletteInput } from '@shared/brand-session'
import { chromaOf, hueDistance } from './harmony'
import { suggestPalettes } from './suggest'

const req = (over: Record<string, unknown>) => SuggestPaletteInput.parse({ mode: 'seed', ...over })
const role = (p: { swatches: { role: string; hex: string }[] }, r: string): string =>
  p.swatches.find((s) => s.role === r)?.hex ?? ''

describe('keep', () => {
  it('keeps the colours exactly and generates only the other roles (mode keep)', () => {
    const out = suggestPalettes(req({ mode: 'keep', keep: ['#2563eb', '#c2410c'] }))
    if (!out.ok) throw new Error(out.error)
    for (const p of out.palettes) {
      expect(role(p, 'primary')).toBe('#2563eb')
      expect(role(p, 'accent')).toBe('#c2410c')
    }
  })

  it('keeps the colour in the industry mode too', () => {
    const out = suggestPalettes(req({ mode: 'industry', industry: 'fintech', keep: ['#7c3aed'] }))
    if (!out.ok) throw new Error(out.error)
    for (const p of out.palettes) expect(role(p, 'primary')).toBe('#7c3aed')
  })

  it('a kept colour is never filtered out by avoid', () => {
    const out = suggestPalettes(
      req({ mode: 'keep', keep: ['#16a34a', '#2563eb'], avoid: ['green'] }),
    )
    if (!out.ok) throw new Error(out.error)
    for (const p of out.palettes) expect(role(p, 'primary')).toBe('#16a34a')
  })

  it('asks for a colour when keep is empty', () => {
    expect(suggestPalettes(req({ mode: 'keep' }))).toMatchObject({ ok: false })
  })
})

describe('avoid', () => {
  it('drops generated roles near a colour name, never shows them', () => {
    const out = suggestPalettes(
      req({ mode: 'industry', industry: 'fintech', avoid: ['blue'], count: 3 }),
    )
    if (!out.ok) return
    for (const p of out.palettes)
      for (const r of ['primary', 'secondary', 'accent'])
        if (chromaOf(role(p, r)) > 0.04)
          expect(hueDistance(role(p, r), '#0000ff')).toBeGreaterThanOrEqual(25)
  })

  it('says which colour name it does not know', () => {
    const out = suggestPalettes(req({ seed: ['#2563eb'], avoid: ['glorp'] }))
    expect(out).toMatchObject({ ok: false, error: expect.stringContaining('glorp') })
  })
})
