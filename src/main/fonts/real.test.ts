import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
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

  describe('download limits', () => {
    const url = 'https://cdn.jsdelivr.net/fontsource/fonts/a.woff2'
    afterEach(() => vi.unstubAllGlobals())

    it('refuses redirects and reads at most 5 MB', async () => {
      const fetchMock = vi.fn(async () => new Response(new Uint8Array(10)))
      vi.stubGlobal('fetch', fetchMock)
      await fetchFontBytes(url)
      expect(fetchMock).toHaveBeenCalledWith(url, expect.objectContaining({ redirect: 'error' }))
    })

    it('stops a body bigger than the cap while streaming', async () => {
      const chunk = new Uint8Array(1024 * 1024)
      let sent = 0
      const body = new ReadableStream<Uint8Array>({
        pull(c) {
          sent += 1
          c.enqueue(chunk)
          if (sent > 50) c.close()
        },
      })
      vi.stubGlobal('fetch', async () => new Response(body))
      await expect(fetchFontBytes(url)).rejects.toThrow(/too big/i)
      expect(sent).toBeLessThan(10)
    })

    it('rejects when Content-Length already says too big', async () => {
      vi.stubGlobal(
        'fetch',
        async () => new Response('x', { headers: { 'content-length': String(6 * 1024 * 1024) } }),
      )
      await expect(fetchFontBytes(url)).rejects.toThrow(/too big/i)
    })
  })

  it('lists the families installed on this computer without failing', async () => {
    const list = await createSystemFonts(readSystemFonts).list()
    expect(Array.isArray(list)).toBe(true)
  }, 30_000)
})
