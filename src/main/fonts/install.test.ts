import { describe, expect, it, vi } from 'vitest'
import type { FontEntry } from '@shared/fonts'
import { catalogueUrl, installCatalogueFont, lettersOf } from './install'
import type { FontInfo } from './install'

const entry: FontEntry = { id: 'lora', family: 'Lora', category: 'serif', licence: 'OFL-1.1' }
const woff2 = Buffer.concat([Buffer.from('wOF2'), Buffer.alloc(40)])
const everything: FontInfo = { family: 'Lora', hasGlyph: () => true }
const deps = (over: Partial<Parameters<typeof installCatalogueFont>[2]> = {}) => ({
  fetchBytes: async () => woff2,
  inspect: () => everything,
  ...over,
})

describe('installCatalogueFont', () => {
  it('returns the woff2 bytes of a good catalogue font', async () => {
    const fetchBytes = vi.fn().mockResolvedValue(woff2)
    const out = await installCatalogueFont(entry, 'Acme', deps({ fetchBytes }))
    expect(out).toEqual({ ok: true, bytes: woff2, ext: 'woff2', family: 'Lora' })
    expect(fetchBytes).toHaveBeenCalledWith(
      'https://cdn.jsdelivr.net/fontsource/fonts/lora@latest/latin-400-normal.woff2',
    )
  })

  it('refuses a licence outside the allowlist without downloading', async () => {
    const fetchBytes = vi.fn()
    const out = await installCatalogueFont(
      { ...entry, licence: 'MIT' as never },
      'Acme',
      deps({ fetchBytes }),
    )
    expect(out).toMatchObject({ ok: false, retry: false })
    expect(fetchBytes).not.toHaveBeenCalled()
  })

  it('is a retryable failure when offline', async () => {
    const out = await installCatalogueFont(
      entry,
      'Acme',
      deps({ fetchBytes: async () => Promise.reject(new Error('offline')) }),
    )
    expect(out).toMatchObject({ ok: false, retry: true })
    expect(out.ok ? '' : out.error).toContain('Retry')
  })

  it('refuses a file over the size cap', async () => {
    const big = Buffer.concat([Buffer.from('wOF2'), Buffer.alloc(5 * 1024 * 1024)])
    expect(
      await installCatalogueFont(entry, 'Acme', deps({ fetchBytes: async () => big })),
    ).toMatchObject({ ok: false, retry: false })
  })

  it('refuses bytes that are not a woff2 or that fontkit cannot read', async () => {
    const html = Buffer.from('<html>error</html>')
    expect(
      await installCatalogueFont(entry, 'Acme', deps({ fetchBytes: async () => html })),
    ).toMatchObject({ ok: false })
    const broken = deps({
      inspect: () => {
        throw new Error('bad')
      },
    })
    expect(await installCatalogueFont(entry, 'Acme', broken)).toMatchObject({ ok: false })
  })

  it('refuses a font with no glyph for a letter of the brand name', async () => {
    const latin: FontInfo = { family: 'Lora', hasGlyph: (cp) => cp < 0x250 }
    const out = await installCatalogueFont(entry, 'Анна', deps({ inspect: () => latin }))
    expect(out).toMatchObject({ ok: false, retry: false })
    expect(out.ok ? '' : out.error).toContain('Choose another font')
    expect(
      await installCatalogueFont(
        entry,
        'Анна',
        deps({ inspect: () => ({ ...latin, hasGlyph: () => true }) }),
      ),
    ).toMatchObject({ ok: true })
  })
})

describe('helpers', () => {
  it('lettersOf keeps only letters, once', () => {
    expect(lettersOf('Acme 2 & Co.').join('')).toBe('AcmeCo')
  })
  it('builds the Fontsource address from the id', () => {
    expect(catalogueUrl(entry)).toContain('/lora@latest/')
  })
})
