import { mkdtemp, readdir, readFile, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import type { BrandAssetRole } from '@shared/brand'
import { createBrandAssets } from './assets'
import { createBrandStore } from './store'
import type { BrandStore } from './store'
import { input } from './test-kit'

let dir: string
let store: BrandStore
let picked: string | undefined
let kitId: string
const assets = () =>
  createBrandAssets({
    store,
    pickFile: async (role: BrandAssetRole) => (role === 'logo' ? picked : picked),
  })

const pngBytes = (w = 40, h = 20): Buffer => {
  const b = Buffer.alloc(33)
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(b)
  b.write('IHDR', 12)
  b.writeUInt32BE(w, 16)
  b.writeUInt32BE(h, 20)
  return b
}
const put = async (name: string, data: Buffer | string): Promise<string> => {
  const file = join(dir, name)
  await writeFile(file, data)
  return file
}
const files = () => readdir(store.assetsDir(kitId)).catch(() => [])

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'mw-brand-assets-'))
  store = createBrandStore({ root: join(dir, 'kits'), trashRoot: join(dir, 'trash') })
  kitId = (await store.create(input())).id
  picked = undefined
})

describe('brand assets', () => {
  it('returns null and changes nothing when the dialog is cancelled', async () => {
    expect(await assets().importAsset(kitId, 'logo')).toBeNull()
    expect(await files()).toEqual([])
  })

  it('imports a logo by copying it, records its size and leaves the original', async () => {
    picked = await put('my logo.png', pngBytes(300, 90))
    const kit = await assets().importAsset(kitId, 'logo')
    expect(kit?.logo).toEqual({ file: 'logo.png', width: 300, height: 90 })
    expect(await files()).toEqual(['logo.png'])
    expect((await readFile(picked)).length).toBe(33)
  })

  it('decides by content: a png renamed .txt is a logo, a text file named .png is not', async () => {
    picked = await put('a.txt', pngBytes())
    expect((await assets().importAsset(kitId, 'logo'))?.logo?.file).toBe('logo.png')
    picked = await put('b.png', 'just text')
    await expect(assets().importAsset(kitId, 'logo')).rejects.toThrow(/png, jpg, webp or svg/i)
  })

  it('rejects an svg with a script', async () => {
    picked = await put('x.svg', '<svg width="1" height="1"><script>1</script></svg>')
    await expect(assets().importAsset(kitId, 'logo')).rejects.toThrow(/not safe/i)
    expect(await files()).toEqual([])
  })

  it('rejects files over 5 MB', async () => {
    picked = await put('big.png', Buffer.concat([pngBytes(), Buffer.alloc(5 * 1024 * 1024)]))
    await expect(assets().importAsset(kitId, 'logo')).rejects.toThrow(/5 MB/)
  })

  it('imports a font per role and keeps the family name', async () => {
    picked = await put('h.woff2', Buffer.from('wOF2 data'))
    const a = await assets().importAsset(kitId, 'heading-font')
    expect(a?.fonts.heading).toEqual({ family: 'Inter', asset: 'heading.woff2' })
    picked = await put('b.otf', Buffer.from('OTTO data'))
    const b = await assets().importAsset(kitId, 'body-font')
    expect(b?.fonts.body.asset).toBe('body.otf')
    expect((await files()).sort()).toEqual(['body.otf', 'heading.woff2'])
  })

  it('rejects an image given as a font and a font given as a logo', async () => {
    picked = await put('x.ttf', pngBytes())
    await expect(assets().importAsset(kitId, 'body-font')).rejects.toThrow(/ttf, otf or woff2/i)
    picked = await put('y.png', Buffer.from('wOF2 data'))
    await expect(assets().importAsset(kitId, 'logo')).rejects.toThrow(/png, jpg, webp or svg/i)
  })

  it('removes the old file when an asset is replaced by one of another type', async () => {
    picked = await put('a.png', pngBytes())
    await assets().importAsset(kitId, 'logo')
    picked = await put('b.svg', '<svg width="10" height="10"></svg>')
    const kit = await assets().importAsset(kitId, 'logo')
    expect(kit?.logo?.file).toBe('logo.svg')
    expect(await files()).toEqual(['logo.svg'])
  })

  it('clears an asset: the file goes away and the kit forgets it', async () => {
    picked = await put('a.png', pngBytes())
    await assets().importAsset(kitId, 'logo')
    const kit = await assets().clearAsset(kitId, 'logo')
    expect(kit.logo).toBeNull()
    expect(await files()).toEqual([])
    picked = await put('h.ttf', Buffer.from([0, 1, 0, 0, 9]))
    await assets().importAsset(kitId, 'heading-font')
    const cleared = await assets().clearAsset(kitId, 'heading-font')
    expect(cleared.fonts.heading).toEqual({ family: 'Inter' })
    expect(await files()).toEqual([])
  })

  it('gives the file path of an asset, or undefined when there is none', async () => {
    expect(await assets().assetPath(kitId, 'logo')).toBeUndefined()
    picked = await put('a.png', pngBytes())
    await assets().importAsset(kitId, 'logo')
    const path = await assets().assetPath(kitId, 'logo')
    expect(path && (await stat(path)).isFile()).toBe(true)
  })
})
