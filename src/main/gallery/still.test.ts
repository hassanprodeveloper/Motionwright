import { mkdir, mkdtemp, readFile, readdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { GenerationSettings } from '@shared/generation'
import type { DestinationId, Kind } from '@shared/generation'
import { createGenerationStore } from '../generations/store'
import type { GenerationStore } from '../generations/store'
import { createVersionStore } from '../versions/store'
import type { VersionStore } from '../versions/store'
import { exportVideo } from './export'
import { createFakeThumbnailer } from './fake'
import { createGalleryIndex } from './index'

let generations: GenerationStore
let versions: VersionStore
let root: string

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'mw-gallery-still-'))
  generations = createGenerationStore(join(root, 'generations'))
  versions = createVersionStore(generations.folder)
  await mkdir(join(root, 'generations'), { recursive: true })
})

/** A generation with one still version made of the given files. */
async function made(
  kind: 'image' | 'slider' | 'pdf',
  destination: DestinationId,
  files: Record<string, string>,
  output: string,
  title = 'Launch: poster?',
) {
  const g = await generations.create({ kind: kind as Kind, destination, title })
  await mkdir(versions.compositionDir(g.id), { recursive: true })
  const dir = versions.tempDir(g.id, 'j')
  await mkdir(dir, { recursive: true })
  for (const [name, text] of Object.entries(files)) await writeFile(join(dir, name), text)
  const previews = Object.keys(files).filter((f) => f.endsWith('.png'))
  await versions.saveStill({
    generationId: g.id,
    outDir: dir,
    media: kind,
    files: previews,
    output,
    settings: GenerationSettings.parse({ kind, destination }),
    brief: '',
  })
  return g
}

describe('gallery thumbnails for stills', () => {
  it('uses the first PNG as is and never runs ffmpeg', async () => {
    const g = await made(
      'slider',
      'instagram-carousel',
      { 'slide-01.png': 'a', 'slide-02.png': 'b' },
      'slide-01.png',
    )
    const thumbs = createFakeThumbnailer()
    const index = createGalleryIndex({
      generations,
      versions,
      thumbnailer: thumbs,
      dependentsOf: async () => [],
    })
    const item = await index.get(g.id)
    expect(item?.thumbnail).toBe('versions/v1/slide-01.png')
    expect(item?.stage).toBe('final')
    expect(thumbs.calls).toEqual([])
  })

  it('uses the first page preview of a PDF', async () => {
    const g = await made(
      'pdf',
      'linkedin-document',
      { 'output.pdf': 'P', 'page-01.png': 'a' },
      'output.pdf',
    )
    const index = createGalleryIndex({
      generations,
      versions,
      thumbnailer: createFakeThumbnailer(),
      dependentsOf: async () => [],
    })
    expect((await index.get(g.id))?.thumbnail).toBe('versions/v1/page-01.png')
  })
})

describe('gallery export of stills', () => {
  const dialogTo = (path: string) => {
    const asked: { defaultName: string; extension?: string }[] = []
    return {
      asked,
      dialog: async (o: { defaultName: string; extension?: string }) => (asked.push(o), path),
    }
  }

  it('saves an image as a PNG named after the title', async () => {
    const g = await made('image', 'poster', { 'output.png': 'IMG' }, 'output.png')
    const target = join(root, 'saved.png')
    const { asked, dialog } = dialogTo(target)
    expect(await exportVideo({ generations, versions, dialog }, g.id)).toEqual({ saved: true })
    expect(await readFile(target, 'utf8')).toBe('IMG')
    expect(asked[0]).toEqual({ defaultName: 'Launch- poster v1.png', extension: 'png' })
  })

  it('saves a PDF post as a PDF, not a preview', async () => {
    const g = await made(
      'pdf',
      'linkedin-document',
      { 'output.pdf': 'PDF', 'page-01.png': 'a' },
      'output.pdf',
    )
    const target = join(root, 'saved.pdf')
    const { asked, dialog } = dialogTo(target)
    await exportVideo({ generations, versions, dialog }, g.id)
    expect(await readFile(target, 'utf8')).toBe('PDF')
    expect(asked[0]?.extension).toBe('pdf')
  })

  it('copies the slides of a slider into a new folder inside the chosen one', async () => {
    const g = await made(
      'slider',
      'instagram-carousel',
      { 'slide-01.png': 'a', 'slide-02.png': 'b' },
      'slide-01.png',
      'Tips',
    )
    const chosen = join(root, 'chosen')
    await mkdir(chosen)
    const folder = async () => chosen
    const result = await exportVideo(
      { generations, versions, dialog: async () => undefined, folder },
      g.id,
    )
    expect(result).toEqual({ saved: true })
    const made1 = await readdir(chosen)
    expect(made1).toEqual(['Tips v1'])
    expect(await readdir(join(chosen, 'Tips v1'))).toEqual(['slide-01.png', 'slide-02.png'])
    expect(await readFile(join(chosen, 'Tips v1', 'slide-02.png'), 'utf8')).toBe('b')
  })

  it('does nothing when the user cancels the folder dialog', async () => {
    const g = await made('slider', 'instagram-carousel', { 'slide-01.png': 'a' }, 'slide-01.png')
    const result = await exportVideo(
      { generations, versions, dialog: async () => undefined, folder: async () => undefined },
      g.id,
    )
    expect(result).toEqual({ saved: false })
  })

  it('asks for a folder only for sliders and says so when none is wired', async () => {
    const g = await made('slider', 'instagram-carousel', { 'slide-01.png': 'a' }, 'slide-01.png')
    await expect(
      exportVideo({ generations, versions, dialog: async () => undefined }, g.id),
    ).rejects.toThrow(/folder/i)
  })
})
