import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { installCatalogueFont } from './install'
import { fetchFontBytes, inspectFont, readSystemFonts } from './real'
import { createSystemFonts } from './system-fonts'

// A real woff2 that ships with the app's design system (Figtree, SIL OFL): proves fontkit reads woff2.
const FIGTREE = readFileSync(
  join(
    process.cwd(),
    'node_modules/@astryxdesign/theme-neutral/fonts/figtree-latin-400-normal.woff2',
  ),
)

describe('fontkit and the real download path', () => {
  it('reads the family and the glyphs of a real woff2', () => {
    const info = inspectFont(FIGTREE)
    expect(info.family).toMatch(/^Figtree/)
    expect(info.hasGlyph('A'.codePointAt(0) ?? 0)).toBe(true)
    expect(info.hasGlyph('Ж'.codePointAt(0) ?? 0)).toBe(false)
  })

  it('refuses a file that is not a font', () => {
    expect(() => inspectFont(Buffer.from('<html></html>'))).toThrow()
  })

  it('installs a real woff2 for a Latin brand name and refuses a Cyrillic one', async () => {
    const entry = {
      id: 'figtree',
      family: 'Figtree',
      category: 'sans-serif',
      licence: 'OFL-1.1',
    } as const
    const deps = { fetchBytes: async () => FIGTREE, inspect: inspectFont }
    expect(await installCatalogueFont(entry, 'Acme Studio 2', deps)).toMatchObject({ ok: true })
    expect(await installCatalogueFont(entry, 'Жуков', deps)).toMatchObject({
      ok: false,
      retry: false,
    })
  })

  it('only downloads from the Fontsource address', async () => {
    await expect(fetchFontBytes('https://example.com/a.woff2')).rejects.toThrow()
  })

  it('lists the families installed on this computer without failing', async () => {
    const list = await createSystemFonts(readSystemFonts).list()
    expect(Array.isArray(list)).toBe(true)
  }, 30_000)
})
