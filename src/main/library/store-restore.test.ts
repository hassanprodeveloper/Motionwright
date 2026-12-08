import { mkdtemp, readdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { createLibraryStore } from './store'
import type { LibraryStore } from './store'

let dir: string
let store: LibraryStore
let source: string

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'mw-lib-restore-'))
  source = join(dir, 'take.mp3')
  await writeFile(source, 'audio')
  store = createLibraryStore({ root: join(dir, 'libraries'), trashRoot: join(dir, 'trash') })
})

const trashed = async (): Promise<string> => {
  const [folder] = await readdir(join(dir, 'trash'))
  if (!folder) throw new Error('nothing in the trash')
  return folder
}

describe('library restore', () => {
  it('keeps the entry record in the trashed folder and puts the entry back', async () => {
    const entry = await store.add('voices', { source, name: 'My voice', seconds: 3 })
    await store.remove('voices', entry.id)
    expect(await store.list('voices')).toEqual([])
    expect(await readdir(join(dir, 'trash', await trashed()))).toContain('entry.json')
    const back = await store.restore('voices', await trashed())
    expect(back).toEqual(entry)
    expect(await store.list('voices')).toEqual([entry])
    expect(await readdir(join(dir, 'libraries', 'voices', entry.id))).not.toContain('entry.json')
    expect(await readdir(join(dir, 'trash'))).toEqual([])
  })

  it('refuses when the entry is already in the library or the folder is gone', async () => {
    const entry = await store.add('music', { source, name: 'Song', seconds: 3 })
    await store.remove('music', entry.id)
    const folder = await trashed()
    await store.restore('music', folder)
    await expect(store.restore('music', folder)).rejects.toThrow()
  })
})
