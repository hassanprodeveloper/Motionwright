import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createTrash } from '../../assets/trash/store'
import { createBrandKitStore, kitsDir } from '../../tools/packs/brand-kit/store'
import { draftKit } from '../../verify/testing/fixtures'
import { registerBrandKitRestore } from './brand-restore'

let dataDir: string
beforeEach(async () => {
  dataDir = await mkdtemp(join(tmpdir(), 'brand-restore-'))
})
afterEach(() => rm(dataDir, { recursive: true, force: true }))

const makeTrash = () => {
  const trash = createTrash({ dataDir, now: () => new Date(), newId: () => 't1' })
  registerBrandKitRestore(trash, dataDir)
  return trash
}

describe('spec 051 AC-27: brand-kit trash restore', () => {
  it('a deleted kit comes back and is listed again', async () => {
    const store = createBrandKitStore(dataDir)
    const kit = await store.create(draftKit())
    const trash = makeTrash()
    const file = join(kitsDir(dataDir), `${kit.id}.json`)
    const id = await trash.put(file, { kind: 'brand-kit', title: kit.name })
    expect(await store.list()).toEqual([])
    await trash.restore(id)
    expect((await store.get(kit.id))?.version).toBe(kit.version + 1)
    expect((await store.list()).map((k) => k.id)).toEqual([kit.id])
  })

  it('an invalid restored file is left alone', async () => {
    await mkdir(kitsDir(dataDir), { recursive: true })
    const file = join(kitsDir(dataDir), 'bad.json')
    await writeFile(file, '{"nope":1}')
    const trash = makeTrash()
    await trash.restore(await trash.put(file, { kind: 'brand-kit', title: 'Bad' }))
    expect(await createBrandKitStore(dataDir).list()).toEqual([])
  })
})
