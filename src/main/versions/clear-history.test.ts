import { mkdir, readFile, readdir, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import type { VersionStore } from './store'
import { id, makeKit, settings } from './test-kit'

let root: string
let store: VersionStore
let rendered: (name: string, text: string) => Promise<string>

beforeEach(async () => {
  ;({ root, store, rendered } = await makeKit('mw-clear-history-'))
})

const makeVersion = async (label: string): Promise<void> => {
  await store.saveDraft({
    generationId: id,
    rendered: await rendered(`${label}.mp4`, `D${label}`),
    settings,
    brief: `Brief ${label}`,
  })
  await store.saveFinal({
    generationId: id,
    rendered: await rendered(`${label}-o.mp4`, `F${label}`),
  })
}

const exists = (path: string): Promise<boolean> =>
  stat(path).then(
    () => true,
    () => false,
  )

describe('clearHistory', () => {
  it('deletes every version except the current one and returns what it removed', async () => {
    await makeVersion('1')
    await makeVersion('2')
    await makeVersion('3')
    expect(await store.clearHistory(id)).toEqual(['v2', 'v1'])
    expect((await store.list(id)).map((v) => v.id)).toEqual(['v3'])
    expect(await readdir(join(root, id, 'versions'))).toEqual(['v3'])
  })

  it('keeps the current version, its number and its snapshot', async () => {
    await makeVersion('1')
    await makeVersion('2')
    await store.clearHistory(id)
    const current = await store.current(id)
    expect(current).toMatchObject({ id: 'v2', number: 2, stage: 'final' })
    const snapshot = JSON.parse(
      await readFile(join(root, id, 'versions', 'v2', 'settings.json'), 'utf8'),
    )
    expect(snapshot.kind).toBe('video')
    expect(await exists(join(root, id, 'versions', 'v2', 'output.mp4'))).toBe(true)
  })

  it('does not renumber: the next version takes the number after the highest', async () => {
    await makeVersion('1')
    await makeVersion('2')
    await store.clearHistory(id)
    await writeFile(join(store.compositionDir(id), 'index.html'), '<p>next</p>')
    const next = await store.saveDraft({
      generationId: id,
      rendered: await rendered('n.mp4', 'N'),
      settings,
      brief: 'next',
    })
    expect(next).toMatchObject({ id: 'v3', number: 3 })
  })

  it('also empties the version trash of rolled back versions', async () => {
    await makeVersion('1')
    await makeVersion('2')
    await writeFile(join(root, id, 'settings.json'), JSON.stringify(settings))
    await store.rollback({ generationId: id, to: 'v1' })
    expect(await exists(join(root, id, '.trash'))).toBe(true)
    await store.clearHistory(id)
    expect(await exists(join(root, id, '.trash'))).toBe(false)
    expect((await store.current(id))?.id).toBe('v1')
  })

  it('does nothing for a generation with one version or none', async () => {
    expect(await store.clearHistory(id)).toEqual([])
    await makeVersion('1')
    expect(await store.clearHistory(id)).toEqual([])
    await mkdir(join(root, id, 'versions', 'v1'), { recursive: true })
    expect((await store.list(id)).length).toBe(1)
  })
})
