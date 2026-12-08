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

  it('refuses a final without a draft and a draft over a final', async () => {
    await expect(
      store.saveFinal({ generationId: id, rendered: await rendered('x.mp4', 'F') }),
    ).rejects.toThrow()
    await store.saveDraft({
      generationId: id,
      rendered: await rendered('a.mp4', 'D'),
      settings,
      brief: '',
    })
    await store.saveFinal({ generationId: id, rendered: await rendered('o.mp4', 'F') })
    await expect(
      store.saveDraft({
        generationId: id,
        rendered: await rendered('b.mp4', 'D2'),
        settings,
        brief: '',
      }),
    ).rejects.toThrow(/final/i)
  })

  it('removes the temporary render folder', async () => {
    await rendered('a.mp4', 'D')
    await store.cleanTemp(id, 'job1')
    expect(existsSync(store.tempDir(id, 'job1'))).toBe(false)
  })
})
