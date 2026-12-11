import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { categoryOf, readFontInfo } from './font-info'

const INTER = readFileSync(new URL('./fixtures/inter-var.woff2', import.meta.url))

describe('font info', () => {
  it('reads the family and the variable axes of a variable woff2', () => {
    expect(readFontInfo(INTER)).toEqual({
      ok: true,
      info: { family: 'Inter', category: 'unknown', variable: true },
    })
  })
  it('refuses bytes that are not a font', () => {
    const out = readFontInfo(Buffer.from('not a font at all'))
    expect(out.ok).toBe(false)
  })
  it('refuses a font with no usable family name', () => {
    expect(readFontInfo(Buffer.from([0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0])).ok).toBe(false)
  })
  it('puts a font in a category from its own flags', () => {
    expect(categoryOf({ fixedPitch: true, panose: [2, 11, 5, 3, 3, 4, 4, 4, 2, 4] })).toBe(
      'monospace',
    )
    expect(categoryOf({ panose: [3, 1, 1, 1, 1, 1, 1, 1, 1, 1] })).toBe('script')
    expect(categoryOf({ panose: [4, 1, 1, 1, 1, 1, 1, 1, 1, 1] })).toBe('display')
    expect(categoryOf({ panose: [2, 11, 5, 3, 3, 4, 4, 4, 2, 4] })).toBe('sans-serif')
    expect(categoryOf({ panose: [2, 2, 5, 3, 3, 4, 4, 4, 2, 4] })).toBe('serif')
    expect(categoryOf({ panose: [2, 0, 0, 0, 0, 0, 0, 0, 0, 0], familyClass: 8 << 8 })).toBe(
      'sans-serif',
    )
    expect(categoryOf({ panose: [2, 0, 0, 0, 0, 0, 0, 0, 0, 0], familyClass: 1 << 8 })).toBe(
      'serif',
    )
    expect(categoryOf({ panose: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] })).toBe('unknown')
  })
})
