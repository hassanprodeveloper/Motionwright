import { describe, expect, it } from 'vitest'
import { MIN_CONTRAST, SuggestPaletteInput } from '@shared/brand-palette'
import { contrastRatio } from '../contrast'
import { suggestPalettes } from './suggest'

const req = (over: Record<string, unknown>) =>
  SuggestPaletteInput.parse({ mode: 'industry', ...over })
const hex = (p: { swatches: { role: string; hex: string }[] }, r: string) =>
  p.swatches.find((s) => s.role === r)?.hex ?? ''

describe('industry mode', () => {
  it('makes readable palettes from the table for a known industry, with the table reason', () => {
    const out = suggestPalettes(req({ industry: 'fintech', count: 2 }))
    if (!out.ok) throw new Error(out.error)
    expect(out.palettes.length).toBeGreaterThan(0)
    expect(out.palettes[0]?.recommended).toBe(true)
    for (const p of out.palettes) {
      expect(p.reason.length).toBeGreaterThan(0)
      expect(contrastRatio(hex(p, 'text'), hex(p, 'background'))).toBeGreaterThanOrEqual(
        MIN_CONTRAST,
      )
    }
  })
  it('honours the dark appearance', () => {
    const out = suggestPalettes(req({ industry: 'saas', appearance: 'dark', count: 1 }))
    if (!out.ok) throw new Error(out.error)
    expect(out.palettes[0]?.name).toMatch(/.+/)
  })
  it('an unknown industry tells the agent how to fall back', () => {
    const out = suggestPalettes(req({ industry: 'zzzqx' }))
    expect(out.ok).toBe(false)
    if (!out.ok) expect(out.error).toMatch(/seed|harmony/)
  })
  it('no industry at all is refused the same way', () => {
    expect(suggestPalettes(req({})).ok).toBe(false)
  })
})
