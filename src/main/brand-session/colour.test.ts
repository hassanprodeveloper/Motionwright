import { describe, expect, it } from 'vitest'
import { contrastRatio, relativeLuminance } from './contrast'
import {
  allowedSet,
  dedupeSwatches,
  hexesIn,
  isAllowed,
  isNeutral,
  roleHint,
  toSwatches,
} from './swatches'

describe('contrast (WCAG 2.x, https://www.w3.org/TR/WCAG21/#dfn-relative-luminance)', () => {
  it('white is 1 and black is 0', () => {
    expect(relativeLuminance('#ffffff')).toBeCloseTo(1, 5)
    expect(relativeLuminance('#000000')).toBe(0)
  })
  it('black on white is 21 and a colour on itself is 1', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5)
    expect(contrastRatio('#336699', '#336699')).toBeCloseTo(1, 5)
  })
  it('does not depend on the order of the two colours', () => {
    expect(contrastRatio('#ffffff', '#767676')).toBeCloseTo(contrastRatio('#767676', '#ffffff'), 8)
  })
  it('#767676 on white is the well-known 4.54 pass and #777777 is 4.48 fail', () => {
    expect(contrastRatio('#767676', '#ffffff')).toBeCloseTo(4.54, 2)
    expect(contrastRatio('#777777', '#ffffff')).toBeCloseTo(4.48, 2)
  })
  it('uses the 0.04045 threshold of the linearisation', () => {
    // sRGB 10/255 = 0.0392 is below 0.04045, so it is divided by 12.92 (not raised to 2.4).
    expect(relativeLuminance('#0a0a0a')).toBeCloseTo(10 / 255 / 12.92, 6)
  })
})

describe('swatches', () => {
  it('tells light, dark, vivid and muted apart', () => {
    expect(roleHint('#fafafa')).toBe('light')
    expect(roleHint('#101010')).toBe('dark')
    expect(roleHint('#f2532c')).toBe('vivid')
    expect(roleHint('#847c7c')).toBe('muted')
  })
  it('drops a colour close to an earlier one and keeps the larger first', () => {
    const out = dedupeSwatches([
      { hex: '#f2532c', population: 100 },
      { hex: '#f4552e', population: 50 },
      { hex: '#3a2e29', population: 20 },
    ])
    expect(out.map((s) => s.hex)).toEqual(['#f2532c', '#3a2e29'])
  })
  it('turns palette entries into at most six shares that sum to 1', () => {
    const raw = Array.from({ length: 9 }, (_, i) => ({
      hex:
        [
          '#ff0000',
          '#00ff00',
          '#0000ff',
          '#ffff00',
          '#ff00ff',
          '#00ffff',
          '#800000',
          '#008000',
          '#000080',
        ][i] ?? '#000000',
      population: 10 + i,
    }))
    const s = toSwatches(raw)
    expect(s.length).toBe(6)
    expect(s.reduce((n, x) => n + x.share, 0)).toBeCloseTo(1, 5)
    expect(s[0]?.share).toBeGreaterThanOrEqual(s[1]?.share ?? 1)
  })
  it('finds hex values a user typed, in 3 and 6 digit form', () => {
    expect(hexesIn('use #F00 and #12abEF, not #12345 or word#abc1')).toEqual(['#ff0000', '#12abef'])
  })
  it('allows swatches, site colours, user hex and any grey, white or black', () => {
    const set = allowedSet({
      swatches: [{ hex: '#f2532c', share: 1, role: 'vivid' }],
      siteColours: ['#112233'],
      themeColor: '#445566',
      userTexts: ['my brand is #ABCDEF'],
    })
    for (const ok of ['#f2532c', '#112233', '#445566', '#abcdef', '#ffffff', '#000000', '#7a7a7a'])
      expect(isAllowed(ok, set)).toBe(true)
    expect(isAllowed('#ff0000', set)).toBe(false)
    expect(isNeutral('#7a7a7b')).toBe(false)
  })
})
