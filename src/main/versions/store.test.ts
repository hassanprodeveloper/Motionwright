import { readFile, readdir, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import type { VersionStore } from './store'
import { id, makeKit, settings } from './test-kit'

let root: string
let store: VersionStore
let rendered: (name: string, text: string) => Promise<string>

beforeEach(async () => {
  ;({ root, store, rendered } = await makeKit('mw-versions-'))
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

  it('keeps the previous draft and makes the next number when a new version is asked for', async () => {
    await store.saveDraft({
      generationId: id,
      rendered: await rendered('a.mp4', 'one'),
      settings,
      brief: '',
    })
    const v = await store.saveDraft({
      generationId: id,
      rendered: await rendered('b.mp4', 'two'),
      settings,
      brief: '',
      request: 'Voiceover refresh',
      newVersion: true,
    })
    expect(v).toMatchObject({ id: 'v2', number: 2, request: 'Voiceover refresh' })
    const dir = join(root, id, 'versions')
    expect((await readdir(dir)).sort()).toEqual(['v1', 'v2'])
    expect(await readFile(join(dir, 'v1', 'draft.mp4'), 'utf8')).toBe('one')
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

  it('removes the temporary render folder', async () => {
    await rendered('a.mp4', 'D')
    await store.cleanTemp(id, 'job1')
    expect(existsSync(store.tempDir(id, 'job1'))).toBe(false)
  })
})

describe('version store: sound names', () => {
  it('keeps the voice and music display names with the version so deleting an entry changes nothing', async () => {
    await store.saveDraft({
      generationId: id,
      rendered: await rendered('draft.mp4', 'D'),
      settings,
      brief: '',
      audioNames: { voice: 'My voice', music: 'Generated music' },
    })
    expect((await store.detail(id, 'v1')).audioNames).toEqual({
      voice: 'My voice',
      music: 'Generated music',
    })
  })

  it('has no names when the version had no sound', async () => {
    await store.saveDraft({
      generationId: id,
      rendered: await rendered('draft.mp4', 'D'),
      settings,
      brief: '',
    })
    expect((await store.detail(id, 'v1')).audioNames).toBeUndefined()
  })
})
