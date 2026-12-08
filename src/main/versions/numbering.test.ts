import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import type { VersionStore } from './store'
import { id, makeKit, settings } from './test-kit'

let root: string
let store: VersionStore
let rendered: (name: string, text: string) => Promise<string>

beforeEach(async () => {
  ;({ root, store, rendered } = await makeKit('mw-numbering-'))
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

describe('version numbering', () => {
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
})
