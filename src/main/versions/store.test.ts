import { mkdir, mkdtemp, readFile, readdir, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { GenerationSettings } from '@shared/generation'
import { createVersionStore } from './store'
import type { VersionStore } from './store'

let root: string
let store: VersionStore
const settings = GenerationSettings.parse({ kind: 'video', destination: 'youtube-video' })
const id = 'g1'

const rendered = async (name: string, text: string): Promise<string> => {
  const dir = store.tempDir(id, 'job1')
  await mkdir(dir, { recursive: true })
  const file = join(dir, name)
  await writeFile(file, text)
  return file
}

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'mw-versions-'))
  store = createVersionStore((g) => join(root, g))
  await mkdir(store.compositionDir(id), { recursive: true })
  await writeFile(join(store.compositionDir(id), 'index.html'), '<p>v1</p>')
})

const finishV1 = async (): Promise<void> => {
  await store.saveDraft({
    generationId: id,
    rendered: await rendered('a.mp4', 'D'),
    settings,
    brief: '',
  })
  await store.saveFinal({ generationId: id, rendered: await rendered('o.mp4', 'F') })
}

describe('version store', () => {
  it('has no version before any render', async () => {
    expect(await store.current(id)).toBeUndefined()
  })

  it('saves v1 as a draft with snapshots and a validated record', async () => {
    const v = await store.saveDraft({
      generationId: id,
      rendered: await rendered('draft.mp4', 'D'),
      settings,
      brief: 'Brief text',
    })
    expect(v).toMatchObject({
      id: 'v1',
      number: 1,
      stage: 'draft',
      draftFile: 'versions/v1/draft.mp4',
    })
    const dir = join(root, id, 'versions', 'v1')
    expect(await readFile(join(dir, 'draft.mp4'), 'utf8')).toBe('D')
    expect(await readFile(join(dir, 'composition', 'index.html'), 'utf8')).toBe('<p>v1</p>')
    expect(await readFile(join(dir, 'brief.md'), 'utf8')).toBe('Brief text')
    expect(JSON.parse(await readFile(join(dir, 'settings.json'), 'utf8')).kind).toBe('video')
    expect(await store.current(id)).toEqual(v)
  })

  it('replaces the draft in place when it is rendered again', async () => {
    await store.saveDraft({
      generationId: id,
      rendered: await rendered('a.mp4', 'one'),
      settings,
      brief: '',
    })
    await writeFile(join(store.compositionDir(id), 'index.html'), '<p>changed</p>')
    const v = await store.saveDraft({
      generationId: id,
      rendered: await rendered('b.mp4', 'two'),
      settings,
      brief: '',
    })
    expect(v.number).toBe(1)
    const dir = join(root, id, 'versions')
    expect(await readdir(dir)).toEqual(['v1'])
    expect(await readFile(join(dir, 'v1', 'draft.mp4'), 'utf8')).toBe('two')
    expect(await readFile(join(dir, 'v1', 'composition', 'index.html'), 'utf8')).toBe(
      '<p>changed</p>',
    )
  })

  it('promotes the draft to final with the output file', async () => {
    await store.saveDraft({
      generationId: id,
      rendered: await rendered('a.mp4', 'D'),
      settings,
      brief: '',
    })
    const v = await store.saveFinal({ generationId: id, rendered: await rendered('out.mp4', 'F') })
    expect(v).toMatchObject({ stage: 'final', outputFile: 'versions/v1/output.mp4' })
    expect(await readFile(join(root, id, 'versions', 'v1', 'output.mp4'), 'utf8')).toBe('F')
  })

  it('refuses a final without a draft', async () => {
    await expect(
      store.saveFinal({ generationId: id, rendered: await rendered('x.mp4', 'F') }),
    ).rejects.toThrow()
  })

  it('creates v2 on the first draft after a final and never touches v1', async () => {
    await finishV1()
    await writeFile(join(store.compositionDir(id), 'index.html'), '<p>v2</p>')
    const v2 = await store.saveDraft({
      generationId: id,
      rendered: await rendered('b.mp4', 'D2'),
      settings,
      brief: 'Brief 2',
      request: 'Slower intro',
    })
    expect(v2).toMatchObject({ id: 'v2', number: 2, stage: 'draft', request: 'Slower intro' })
    const v1Dir = join(root, id, 'versions', 'v1')
    expect(await readFile(join(v1Dir, 'output.mp4'), 'utf8')).toBe('F')
    expect(await readFile(join(v1Dir, 'composition', 'index.html'), 'utf8')).toBe('<p>v1</p>')
    expect((await store.get(id, 'v1'))?.stage).toBe('final')
    expect(await readFile(join(root, id, 'versions', 'v2', 'brief.md'), 'utf8')).toBe('Brief 2')
  })

  it('replaces a draft that is not final in place and keeps its number', async () => {
    await finishV1()
    await store.saveDraft({
      generationId: id,
      rendered: await rendered('b.mp4', 'a'),
      settings,
      brief: '',
      request: 'One',
    })
    const again = await store.saveDraft({
      generationId: id,
      rendered: await rendered('c.mp4', 'b'),
      settings,
      brief: '',
      request: 'Two',
    })
    expect(again).toMatchObject({ id: 'v2', request: 'Two' })
    expect((await store.list(id)).map((v) => v.id)).toEqual(['v2', 'v1'])
  })

  it('lists newest first, current is the highest number and get finds one', async () => {
    expect(await store.list(id)).toEqual([])
    await finishV1()
    await store.saveDraft({
      generationId: id,
      rendered: await rendered('b.mp4', 'D2'),
      settings,
      brief: '',
    })
    expect((await store.list(id)).map((v) => v.number)).toEqual([2, 1])
    expect((await store.current(id))?.id).toBe('v2')
    expect((await store.get(id, 'v1'))?.stage).toBe('final')
    expect(await store.get(id, 'v9')).toBeUndefined()
  })

  it('removes the temporary render folder', async () => {
    await rendered('a.mp4', 'D')
    await store.cleanTemp(id, 'job1')
    expect(existsSync(store.tempDir(id, 'job1'))).toBe(false)
  })
})
