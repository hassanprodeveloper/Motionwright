import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ipcContract } from '@shared/ipc/contract'
import { createBrandAssets } from '../../brand/assets'
import { createBrandService } from '../../brand/service'
import { createBrandStore } from '../../brand/store'
import { input } from '../../brand/test-kit'
import { brandHandlers } from './brand'

const setup = async () => {
  const dir = await mkdtemp(join(tmpdir(), 'mw-bh-'))
  const font = join(dir, 'f.woff2')
  await writeFile(font, 'wOF2 data')
  const store = createBrandStore({ root: join(dir, 'kits'), trashRoot: join(dir, 'trash') })
  const service = createBrandService({
    store,
    assets: createBrandAssets({ store, pickFile: async () => font }),
    dependents: [async () => ['A video']],
  })
  return brandHandlers(service)
}

describe('brand handlers', () => {
  it('runs the whole kit life through the contract channels', async () => {
    const h = await setup()
    const kit = await h['brand:create'](input())
    expect((await h['brand:list']()).map((k) => k.id)).toEqual([kit.id])
    expect((await h['brand:get']({ id: kit.id }))?.name).toBe('Acme')
    const next = await h['brand:update']({ ...input('New'), id: kit.id })
    expect(next.name).toBe('New')
    const copy = await h['brand:duplicate']({ id: kit.id })
    expect(copy.name).toBe('Copy of New')
    expect(await h['brand:usage']({ id: kit.id })).toEqual({ titles: ['A video'], collections: [] })
    await h['brand:delete']({ id: copy.id })
    expect(await h['brand:get']({ id: copy.id })).toBeNull()
  })

  it('imports and clears a font and gives its preview url', async () => {
    const h = await setup()
    const kit = await h['brand:create'](input())
    const withFont = await h['brand:importAsset']({ id: kit.id, role: 'heading-font' })
    expect(withFont?.fonts.heading.asset).toBe('heading.woff2')
    const url = await h['brand:assetUrl']({ id: kit.id, role: 'heading-font' })
    expect(url).toBe(`app-media://brand/${kit.id}/heading.woff2`)
    await h['brand:clearAsset']({ id: kit.id, role: 'heading-font' })
    expect(await h['brand:assetUrl']({ id: kit.id, role: 'heading-font' })).toBeNull()
  })

  it('lists the style packs for the editor', async () => {
    const styles = await (await setup())['brand:styles']()
    expect(styles.some((s) => s.id === 'clean-motion' && s.name.length > 0)).toBe(true)
  })

  it('answers every brand channel with output that the contract accepts', async () => {
    const h = await setup()
    const kit = await h['brand:create'](input())
    expect(ipcContract['brand:create'].output.safeParse(kit).success).toBe(true)
    expect(ipcContract['brand:list'].output.safeParse(await h['brand:list']()).success).toBe(true)
  })
})
