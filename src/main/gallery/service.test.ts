import { mkdir, mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { createGenerationStore } from '../generations/store'
import type { GenerationStore } from '../generations/store'
import { createVersionStore } from '../versions/store'
import { createFakeThumbnailer } from './fake'
import { createGalleryService } from './service'
import type { GalleryService } from './service'

let generations: GenerationStore
let service: GalleryService
let busy: Set<string>

beforeEach(async () => {
  const root = await mkdtemp(join(tmpdir(), 'mw-gsvc-'))
  generations = createGenerationStore(join(root, 'generations'))
  await mkdir(join(root, 'generations'), { recursive: true })
  busy = new Set()
  service = createGalleryService({
    generations,
    versions: createVersionStore(generations.folder),
    thumbnailer: createFakeThumbnailer(),
    isBusy: (id) => busy.has(id),
    dialog: async () => undefined,
    dependentsOf: async () => [],
  })
})
const make = (title: string) => generations.create({ kind: 'video', destination: 'ad', title })

describe('gallery service', () => {
  it('lists, renames and returns the renamed item', async () => {
    const g = await make('A')
    expect((await service.list()).map((i) => i.title)).toEqual(['A'])
    expect((await service.rename(g.id, ' B ')).title).toBe('B')
    expect((await generations.list())[0]?.title).toBe('B')
  })

  it('deletes to the trash and restores the same item', async () => {
    const g = await make('A')
    const { trashId } = await service.delete(g.id)
    expect(await service.list()).toEqual([])
    expect(await generations.get(g.id)).toBeUndefined()
    const back = await service.restore(trashId)
    expect(back).toMatchObject({ id: g.id, title: 'A' })
    expect(await service.list()).toHaveLength(1)
  })

  it('refuses to delete while a turn or render runs, and keeps the generation', async () => {
    const g = await make('A')
    busy.add(g.id)
    await expect(service.delete(g.id)).rejects.toThrow(/finish/i)
    expect(await generations.get(g.id)).toBeDefined()
    busy.delete(g.id)
    await expect(service.delete(g.id)).resolves.toBeDefined()
  })

  it('refuses to export a generation with no video', async () => {
    const g = await make('A')
    await expect(service.export(g.id)).rejects.toThrow(/no video/i)
  })
})
