import { existsSync } from 'node:fs'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { GenerationSettings } from '@shared/generation'
import { beforeEach, describe, expect, it } from 'vitest'
import type { VersionStore } from './store'
import { id, makeKit } from './test-kit'

const settings = GenerationSettings.parse({ kind: 'slider', destination: 'instagram-carousel' })
let root: string
let store: VersionStore

/** A finished export folder, as the still exporter leaves it. */
async function exported(files: Record<string, string>): Promise<string> {
  const dir = store.tempDir(id, `job${Math.random()}`)
  await mkdir(dir, { recursive: true })
  for (const [name, text] of Object.entries(files)) await writeFile(join(dir, name), text)
  return dir
}
const slides = (n: number, tag = 's') =>
  Object.fromEntries(Array.from({ length: n }, (_, i) => [`slide-0${i + 1}.png`, `${tag}${i + 1}`]))

beforeEach(async () => {
  ;({ root, store } = await makeKit('mw-still-versions-'))
})

describe('saveStill', () => {
  it('saves a slider as a final version with ordered files and snapshots', async () => {
    const dir = await exported(slides(3))
    const v = await store.saveStill({
      generationId: id,
      outDir: dir,
      media: 'slider',
      files: ['slide-01.png', 'slide-02.png', 'slide-03.png'],
      output: 'slide-01.png',
      settings,
      brief: 'B',
      request: 'Make it',
    })
    expect(v).toMatchObject({
      id: 'v1',
      stage: 'final',
      media: 'slider',
      draftFile: 'versions/v1/slide-01.png',
      outputFile: 'versions/v1/slide-01.png',
      outputFiles: [
        'versions/v1/slide-01.png',
        'versions/v1/slide-02.png',
        'versions/v1/slide-03.png',
      ],
      request: 'Make it',
    })
    const vdir = join(root, id, 'versions', 'v1')
    expect(await readFile(join(vdir, 'slide-02.png'), 'utf8')).toBe('s2')
    expect(await readFile(join(vdir, 'composition', 'index.html'), 'utf8')).toBe('<p>v1</p>')
    expect(await store.current(id)).toEqual(v)
  })

  it('keeps the pdf as the deliverable and the first page as the preview', async () => {
    const dir = await exported({ 'output.pdf': 'PDF', 'page-01.png': 'p1', 'page-02.png': 'p2' })
    const v = await store.saveStill({
      generationId: id,
      outDir: dir,
      media: 'pdf',
      files: ['page-01.png', 'page-02.png'],
      output: 'output.pdf',
      settings,
      brief: '',
    })
    expect(v).toMatchObject({
      draftFile: 'versions/v1/page-01.png',
      outputFile: 'versions/v1/output.pdf',
      media: 'pdf',
    })
    expect(await readFile(join(root, id, 'versions', 'v1', 'output.pdf'), 'utf8')).toBe('PDF')
  })

  it('creates the next version every time and never overwrites one', async () => {
    const one = await store.saveStill({
      generationId: id,
      outDir: await exported(slides(2, 'a')),
      media: 'slider',
      files: ['slide-01.png', 'slide-02.png'],
      output: 'slide-01.png',
      settings,
      brief: '',
    })
    const two = await store.saveStill({
      generationId: id,
      outDir: await exported(slides(2, 'b')),
      media: 'slider',
      files: ['slide-01.png', 'slide-02.png'],
      output: 'slide-01.png',
      settings,
      brief: '',
    })
    expect([one.id, two.id]).toEqual(['v1', 'v2'])
    expect(await readFile(join(root, id, 'versions', 'v1', 'slide-01.png'), 'utf8')).toBe('a1')
    expect((await store.list(id)).map((v) => v.id)).toEqual(['v2', 'v1'])
  })

  it('lists the files of a still version', async () => {
    const dir = await exported(slides(2))
    await store.saveStill({
      generationId: id,
      outDir: dir,
      media: 'slider',
      files: ['slide-01.png', 'slide-02.png'],
      output: 'slide-01.png',
      settings,
      brief: '',
    })
    const detail = await store.detail(id, 'v1')
    expect(detail.files).toEqual(
      expect.arrayContaining(['slide-01.png', 'slide-02.png', 'settings.json']),
    )
  })

  it('rolls back a still: newer versions go to the trash and the composition returns', async () => {
    const mk = async (tag: string) => {
      await writeFile(join(store.compositionDir(id), 'index.html'), `<p>${tag}</p>`)
      return store.saveStill({
        generationId: id,
        outDir: await exported(slides(2, tag)),
        media: 'slider',
        files: ['slide-01.png', 'slide-02.png'],
        output: 'slide-01.png',
        settings,
        brief: tag,
      })
    }
    await mkdir(join(root, id), { recursive: true })
    await writeFile(join(root, id, 'settings.json'), JSON.stringify(settings))
    await mk('one')
    await mk('two')
    expect(await store.rollback({ generationId: id, to: 'v1' })).toEqual(['v2'])
    expect(await readdir(join(root, id, 'versions'))).toEqual(['v1'])
    expect(existsSync(join(root, id, '.trash'))).toBe(true)
    expect(await readFile(join(store.compositionDir(id), 'index.html'), 'utf8')).toBe('<p>one</p>')
    expect((await store.current(id))?.media).toBe('slider')
  })

  it('still parses a record written before stills existed', async () => {
    const dir = join(root, id, 'versions', 'v1')
    await mkdir(dir, { recursive: true })
    await writeFile(
      join(dir, 'version.json'),
      JSON.stringify({
        id: 'v1',
        number: 1,
        stage: 'draft',
        createdAt: 'x',
        draftFile: 'versions/v1/draft.mp4',
      }),
    )
    expect((await store.get(id, 'v1'))?.media).toBeUndefined()
  })
})
