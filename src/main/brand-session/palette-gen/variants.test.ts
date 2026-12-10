import { describe, expect, it } from 'vitest'
import { MIN_CONTRAST, SuggestPaletteInput } from '@shared/brand-session'
import { contrastRatio } from '../contrast'
import { suggestPalettes } from './suggest'

const req = (over: Record<string, unknown>) =>
  SuggestPaletteInput.parse({ mode: 'seed', seed: ['#2563eb'], ...over })
const hex = (p: { swatches: { role: string; hex: string }[] }, r: string) =>
  p.swatches.find((s) => s.role === r)?.hex ?? ''
const run = (over: Record<string, unknown>) => {
  const out = suggestPalettes(req(over))
  if (!out.ok) throw new Error(out.error)
  return out.palettes
}
const luminance = (h: string) => contrastRatio(h, '#000000')

describe('light and dark variants', () => {
  it('both makes a light and a dark set from the same seed', () => {
    const [light, dark] = run({ variant: 'both' })
    expect(run({ variant: 'both' })).toHaveLength(2)
    expect(hex(light!, 'primary')).toBe('#2563eb')
    expect(hex(dark!, 'primary')).toBe('#2563eb')
    expect(light!.name).toMatch(/light/i)
    expect(dark!.name).toMatch(/dark/i)
    expect(luminance(hex(light!, 'background'))).toBeGreaterThan(
      luminance(hex(dark!, 'background')),
    )
  })
  it('checks contrast in each variant', () => {
    for (const p of run({ variant: 'both' })) {
      expect(contrastRatio(hex(p, 'text'), hex(p, 'background'))).toBeGreaterThanOrEqual(
        MIN_CONTRAST,
      )
      expect(p.badges.every((b) => b.pass)).toBe(true)
    }
  })
  it('recommends only the first', () => {
    expect(run({ variant: 'both' }).map((p) => p.recommended === true)).toEqual([true, false])
  })
  it('works for the other modes too', () => {
    expect(run({ mode: 'mood', mood: 'calm', seed: undefined, variant: 'both' })).toHaveLength(2)
  })
  it('light or dark alone behaves like appearance', () => {
    const dark = run({ variant: 'dark', count: 1 })[0]!
    expect(dark).toEqual(run({ appearance: 'dark', count: 1 })[0])
  })
  it('passes a source error through', () => {
    const out = suggestPalettes(
      SuggestPaletteInput.parse({ mode: 'industry', industry: 'zzzqx', variant: 'both' }),
    )
    expect(out.ok).toBe(false)
  })
})
