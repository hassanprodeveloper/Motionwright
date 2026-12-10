import { describe, expect, it } from 'vitest'
import { MIN_CONTRAST, SuggestPaletteInput } from '@shared/brand-session'
import { contrastRatio } from '../contrast'
import { hueDistance } from './harmony'
import { suggestPalettes } from './suggest'
import type { PaletteSource } from './types'

const req = (over: Record<string, unknown>) => SuggestPaletteInput.parse({ mode: 'seed', ...over })
const role = (p: { swatches: { role: string; hex: string }[] }, r: string): string =>
  p.swatches.find((s) => s.role === r)?.hex ?? ''

const only = (proposal: Record<string, unknown>): PaletteSource => ({
  modes: ['industry', 'mood'],
  propose: () => ({
    ok: true,
    proposals: [
      {
        name: 'Test',
        reason: 'A bakery wants warm browns.',
        primary: '#8b4513',
        secondary: '#d2a679',
        accent: '#b22222',
        tint: '#8b4513',
        appearance: 'light',
        keep: [],
        ...proposal,
      },
    ],
  }),
})

describe('suggestPalettes', () => {
  it('makes up to three palettes around a seed and keeps the seed exactly', () => {
    const out = suggestPalettes(req({ seed: ['#0a7d5a'], count: 3 }))
    expect(out.ok).toBe(true)
    if (!out.ok) return
    expect(out.palettes.length).toBeGreaterThan(0)
    expect(out.palettes.length).toBeLessThanOrEqual(3)
    expect(out.palettes.filter((p) => p.recommended)).toHaveLength(1)
    for (const p of out.palettes) expect(role(p, 'primary')).toBe('#0a7d5a')
  })

  it('every palette passes text and accent contrast, in light and dark', () => {
    for (const appearance of ['light', 'dark'] as const)
      for (const seed of ['#0a7d5a', '#ffd400', '#ff3b30', '#222222', '#6a5acd']) {
        const out = suggestPalettes(req({ seed: [seed], appearance }))
        if (!out.ok) continue
        for (const p of out.palettes) {
          const bg = role(p, 'background')
          expect(contrastRatio(role(p, 'text'), bg)).toBeGreaterThanOrEqual(MIN_CONTRAST)
          expect(contrastRatio(role(p, 'accent'), bg)).toBeGreaterThanOrEqual(3)
          expect(p.badges.every((b) => b.pass)).toBe(true)
        }
      }
  })

  it('dark appearance gives a dark background, light a light one', () => {
    const dark = suggestPalettes(req({ seed: ['#0a7d5a'], appearance: 'dark', count: 1 }))
    const light = suggestPalettes(req({ seed: ['#0a7d5a'], appearance: 'light', count: 1 }))
    if (!dark.ok || !light.ok) throw new Error('expected palettes')
    expect(contrastRatio(role(dark.palettes[0]!, 'background'), '#000000')).toBeLessThan(3)
    expect(contrastRatio(role(light.palettes[0]!, 'background'), '#ffffff')).toBeLessThan(1.5)
  })

  it('keeps a second given colour as the accent when it can be read', () => {
    const out = suggestPalettes(req({ seed: ['#0a7d5a', '#c2410c'] }))
    if (!out.ok) throw new Error('expected palettes')
    for (const p of out.palettes) expect(role(p, 'accent')).toBe('#c2410c')
  })

  it('harmony mode follows the colour wheel rule', () => {
    const out = suggestPalettes(
      req({ mode: 'harmony', harmony: 'triadic', seed: ['#2563eb'], count: 1 }),
    )
    if (!out.ok) throw new Error('expected palettes')
    const p = out.palettes[0]!
    expect(p.name.toLowerCase()).toContain('triadic')
    expect(hueDistance(role(p, 'primary'), role(p, 'secondary'))).toBeGreaterThan(90)
  })

  it('asks for a seed when none is given', () => {
    for (const mode of ['seed', 'harmony'] as const) {
      const out = suggestPalettes(req({ mode }))
      expect(out).toMatchObject({ ok: false })
      if (!out.ok) expect(out.error).toMatch(/colour/i)
    }
  })

  it('filters colours to avoid by hue distance', () => {
    const out = suggestPalettes(
      req({
        mode: 'harmony',
        harmony: 'analogous',
        seed: ['#2563eb'],
        avoid: ['#16a34a'],
        count: 3,
      }),
    )
    if (!out.ok) return
    for (const p of out.palettes)
      for (const r of ['secondary', 'accent'])
        expect(hueDistance(role(p, r), '#16a34a')).toBeGreaterThan(25)
  })

  it('says plainly when a mode is not available yet', () => {
    const out = suggestPalettes(req({ mode: 'industry', industry: 'bakery' }))
    expect(out).toMatchObject({ ok: false })
    if (!out.ok) expect(out.error).toMatch(/not available yet/i)
  })

  it('accepts another source for a mode (the seam for industry and mood)', () => {
    const out = suggestPalettes(req({ mode: 'industry', industry: 'bakery' }), [only({})])
    if (!out.ok) throw new Error(out.error)
    expect(out.palettes[0]!.name).toBe('Test')
    expect(out.palettes[0]!.reason).toContain('bakery')
  })

  it('drops a proposal whose kept accent cannot be read', () => {
    const out = suggestPalettes(req({ mode: 'mood' }), [
      only({ accent: '#ffff00', keep: ['accent'] }),
    ])
    expect(out).toMatchObject({ ok: false })
  })
})
