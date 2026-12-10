import { describe, expect, it, vi } from 'vitest'
import { CATALOGUE, catalogueEntry } from './catalogue'
import { cleanFamilies, createSystemFonts } from './system-fonts'

describe('system fonts', () => {
  it('cleans quotes, duplicates and order', () => {
    expect(cleanFamilies(['"Zed"', ' Arial ', 'arial', "'Helvetica Neue'", ''])).toEqual([
      'Arial',
      'Helvetica Neue',
      'Zed',
    ])
  })

  it('reads once, caches, and reads again on refresh', async () => {
    const read = vi.fn().mockResolvedValueOnce(['Arial']).mockResolvedValueOnce(['Arial', 'Menlo'])
    const fonts = createSystemFonts(read)
    expect(await fonts.list()).toEqual(['Arial'])
    expect(await fonts.list()).toEqual(['Arial'])
    expect(read).toHaveBeenCalledTimes(1)
    expect(await fonts.list(true)).toEqual(['Arial', 'Menlo'])
    expect(await fonts.has('menlo')).toBe(true)
    expect(await fonts.has('Nope')).toBe(false)
  })

  it('treats a failed read as no fonts and tries again on refresh', async () => {
    const read = vi.fn().mockRejectedValueOnce(new Error('x')).mockResolvedValueOnce(['Arial'])
    const fonts = createSystemFonts(read)
    expect(await fonts.list()).toEqual([])
    expect(await fonts.list(true)).toEqual(['Arial'])
  })
})

describe('catalogue', () => {
  it('lists about 100 unique families with allowed licences and valid ids', () => {
    expect(CATALOGUE.length).toBeGreaterThanOrEqual(95)
    expect(new Set(CATALOGUE.map((e) => e.id)).size).toBe(CATALOGUE.length)
    expect(new Set(CATALOGUE.map((e) => e.licence))).toEqual(
      new Set(['OFL-1.1', 'Apache-2.0', 'UFL-1.0']),
    )
  })

  it('finds an entry by family name', () => {
    expect(catalogueEntry(' playfair display ')).toMatchObject({
      id: 'playfair-display',
      category: 'serif',
    })
    expect(catalogueEntry('Roboto Slab')?.licence).toBe('Apache-2.0')
    expect(catalogueEntry('Comic Sans')).toBeUndefined()
  })
})
