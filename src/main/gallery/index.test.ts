import { mkdir, mkdtemp, utimes, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { GenerationSettings } from '@shared/generation'
import { createGenerationStore } from '../generations/store'
import type { GenerationStore } from '../generations/store'
import { createVersionStore } from '../versions/store'
import type { VersionStore } from '../versions/store'
import { createFakeThumbnailer } from './fake'
import type { FakeThumbnailer } from './fake'
import { createGalleryIndex } from './index'
import type { GalleryIndex } from './index'

let generations: GenerationStore
let versions: VersionStore
let thumbs: FakeThumbnailer
let gallery: GalleryIndex

const setup = (fails = false, dependents: string[] = []) => {
  thumbs = createFakeThumbnailer(fails)
  gallery = createGalleryIndex({
    generations,
    versions,
    thumbnailer: thumbs,
    dependentsOf: async () => dependents,
  })
}

beforeEach(async () => {
  const root = await mkdtemp(join(tmpdir(), 'mw-gallery-'))
  generations = createGenerationStore(join(root, 'generations'))
  versions = createVersionStore(generations.folder)
  await mkdir(join(root, 'generations'), { recursive: true })
  setup()
})

/** A generation with a draft v1 (and a final when asked). */
async function made(title: string, final = false) {
  const g = await generations.create({ kind: 'video', destination: 'youtube-short', title })
  await mkdir(versions.compositionDir(g.id), { recursive: true })
  const dir = versions.tempDir(g.id, 'j')
  await mkdir(dir, { recursive: true })
  await writeFile(join(dir, 'draft.mp4'), 'draft')
  const settings = GenerationSettings.parse({ kind: 'video', destination: 'youtube-short' })
  await versions.saveDraft({
    generationId: g.id,
    rendered: join(dir, 'draft.mp4'),
    settings,
    brief: '',
  })
  if (final) {
    await writeFile(join(dir, 'output.mp4'), 'final')
    await versions.saveFinal({ generationId: g.id, rendered: join(dir, 'output.mp4') })
  }
  return g
}

describe('gallery index', () => {
  it('lists one item per generation, newest first, with its current version', async () => {
    const a = await made('A', true)
    const b = await made('B')
    const items = await gallery.list()
    expect(items.map((i) => i.id)).toEqual([b.id, a.id])
    expect(items[1]).toMatchObject({
      title: 'A',
      kind: 'video',
      destination: 'youtube-short',
      currentVersionId: 'v1',
      stage: 'final',
      versionCount: 1,
      dependents: [],
    })
    expect(items[0]?.stage).toBe('draft')
  })

  it('includes a generation that has no version yet', async () => {
    const g = await generations.create({ kind: 'video', destination: 'ad', title: 'Empty' })
    const [item] = await gallery.list()
    expect(item).toMatchObject({ id: g.id, currentVersionId: null, stage: null, versionCount: 0 })
    expect(item?.thumbnail).toBeUndefined()
    expect(thumbs.calls).toHaveLength(0)
  })

  it('makes a missing thumbnail beside the version from the playable file', async () => {
    const g = await made('A', true)
    const [item] = await gallery.list()
    expect(item?.thumbnail).toBe('versions/v1/thumb.jpg')
    expect(thumbs.calls).toEqual([
      {
        video: join(generations.folder(g.id), 'versions/v1/output.mp4'),
        out: join(generations.folder(g.id), 'versions/v1/thumb.jpg'),
      },
    ])
  })

  it('does not make a thumbnail twice', async () => {
    await made('A')
    await gallery.list()
    await gallery.list()
    expect(thumbs.calls).toHaveLength(1)
  })

  it('makes it again when the video is newer than the thumbnail', async () => {
    const g = await made('A')
    await gallery.list()
    const video = join(generations.folder(g.id), 'versions/v1/draft.mp4')
    const later = new Date(Date.now() + 60_000)
    await utimes(video, later, later)
    await gallery.list()
    expect(thumbs.calls).toHaveLength(2)
  })

  it('shows no thumbnail, and no error, when making one fails', async () => {
    setup(true)
    await made('A')
    const [item] = await gallery.list()
    expect(item?.thumbnail).toBeUndefined()
    expect(item?.currentVersionId).toBe('v1')
  })

  it('reports what depends on a generation', async () => {
    setup(false, ['Brand kit Acme'])
    await made('A')
    expect((await gallery.list())[0]?.dependents).toEqual(['Brand kit Acme'])
  })

  it('finds one item by id, or nothing', async () => {
    const g = await made('A')
    expect((await gallery.get(g.id))?.title).toBe('A')
    expect(await gallery.get('00000000-0000-4000-8000-000000000000')).toBeUndefined()
  })
})
