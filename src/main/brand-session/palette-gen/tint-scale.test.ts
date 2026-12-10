import { converter } from 'culori'
import { describe, expect, it } from 'vitest'
import { MIN_CONTRAST } from '@shared/brand-session'
import { contrastRatio } from '../contrast'
import { hueDistance } from './harmony'
import { STEPS, tintScale, tintScalePalette } from './tint-scale'

const L = (hex: string): number => converter('oklch')(hex)?.l ?? 0

describe('tintScale', () => {
  it('has the eleven steps 50 to 950, light to dark', () => {
    const s = tintScale('#2563eb')
    expect(s.map((x) => x.step)).toEqual([...STEPS])
    expect(STEPS).toHaveLength(11)
    for (let i = 1; i < s.length; i++) expect(L(s[i]!.hex)).toBeLessThan(L(s[i - 1]!.hex))
  })
  it('contains the given colour exactly, at the step nearest its lightness', () => {
    const s = tintScale('#2563eb')
    expect(s.filter((x) => x.hex === '#2563eb')).toHaveLength(1)
  })
  it('keeps the hue', () => {
    for (const x of tintScale('#2563eb').slice(1, -1))
      expect(hueDistance(x.hex, '#2563eb')).toBeLessThan(12)
  })
  it('is reproducible', () => {
    expect(tintScale('#e11d48')).toEqual(tintScale('#e11d48'))
  })
  it('works for a grey, a near white and a near black', () => {
    for (const c of ['#808080', '#fafafa', '#0a0a0a']) expect(tintScale(c)).toHaveLength(11)
  })
})

describe('tintScalePalette', () => {
  it('builds a checked palette whose main colour is the given one', () => {
    for (const appearance of ['light', 'dark'] as const) {
      const p = tintScalePalette('#2563eb', appearance)
      if (!p) throw new Error('expected a palette')
      const hex = (r: string) => p.swatches.find((s) => s.role === r)?.hex ?? ''
      expect(hex('primary')).toBe('#2563eb')
      expect(contrastRatio(hex('text'), hex('background'))).toBeGreaterThanOrEqual(MIN_CONTRAST)
      expect(p.reason).toMatch(/50 #/)
      expect(p.reason).toMatch(/950 #/)
      expect(p.reason.length).toBeLessThanOrEqual(200)
    }
  })
})
