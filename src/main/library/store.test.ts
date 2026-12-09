import { mkdir, mkdtemp, readdir, readFile, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { createLibraryStore } from './store'
import type { LibraryStore } from './store'

let dir: string
let store: LibraryStore
let source: string

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'mw-lib-'))
  source = join(dir, 'my narration.mp3')
  await writeFile(source, 'audio-bytes')
  store = createLibraryStore({ root: join(dir, 'libraries'), trashRoot: join(dir, 'trash') })
})

const add = (lib: 'voices' | 'music' = 'voices', name = 'Narration') =>
  store.add(lib, { source, name, seconds: 12.5 })

describe('library store', () => {
  it('starts empty', async () => {
    expect(await store.list('voices')).toEqual([])
  })

  it('adds an entry by copying the file and leaves the original untouched', async () => {
    const entry = await add()
    expect(entry.name).toBe('Narration')
    expect(entry.source).toBe('upload')
    expect(await readFile(source, 'utf8')).toBe('audio-bytes')
    const copy = store.filePath('voices', entry)
    expect(copy).not.toBe(source)
    expect(await readFile(copy, 'utf8')).toBe('audio-bytes')
    expect(await store.list('voices')).toHaveLength(1)
    expect(await store.list('music')).toHaveLength(0)
  })

  it('writes index.json atomically as validated JSON', async () => {
    await add()
    const files = await readdir(join(dir, 'libraries', 'voices'))
    expect(files).toContain('index.json')
    expect(files.some((f) => f.endsWith('.tmp'))).toBe(false)
    expect(
      JSON.parse(await readFile(join(dir, 'libraries', 'voices', 'index.json'), 'utf8')).entries,
    ).toHaveLength(1)
  })

  it('renames within 1 to 60 characters', async () => {
    const entry = await add()
    expect((await store.rename('voices', entry.id, '  Ana  ')).name).toBe('Ana')
    await expect(store.rename('voices', entry.id, '')).rejects.toThrow()
    await expect(store.rename('voices', entry.id, 'x'.repeat(61))).rejects.toThrow()
    await expect(store.rename('voices', crypto.randomUUID(), 'a')).rejects.toThrow(
      /not in the library/,
    )
  })

  it('deletes by moving the entry folder to the trash', async () => {
    const entry = await add()
    await store.remove('voices', entry.id)
    expect(await store.list('voices')).toEqual([])
    const trashed = await readdir(join(dir, 'trash'))
    expect(trashed).toHaveLength(1)
    expect((await stat(join(dir, 'trash', trashed[0] ?? ''))).isDirectory()).toBe(true)
  })

  it('caches a transcript on the entry', async () => {
    const entry = await add()
    await store.setTranscript('voices', entry.id, [{ text: 'hi', start: 0, end: 0.4 }])
    expect((await store.get('voices', entry.id))?.transcript).toHaveLength(1)
  })

  it('backs up a corrupt index and starts empty', async () => {
    await add()
    await writeFile(join(dir, 'libraries', 'voices', 'index.json'), '{ not json')
    expect(await store.list('voices')).toEqual([])
    const files = await readdir(join(dir, 'libraries', 'voices'))
    expect(files.some((f) => f.startsWith('index.corrupt-'))).toBe(true)
    await add()
    expect(await store.list('voices')).toHaveLength(1)
  })

  it('treats an index that fails validation as corrupt', async () => {
    await mkdir(join(dir, 'libraries', 'music'), { recursive: true })
    await writeFile(
      join(dir, 'libraries', 'music', 'index.json'),
      JSON.stringify({ entries: [{ id: 1 }] }),
    )
    expect(await store.list('music')).toEqual([])
  })

  it('keeps the kind, the rights time and the stored file name of an own voice, and reads old entries as recordings', async () => {
    const own = await store.add('voices', {
      source,
      name: 'Me',
      seconds: 12,
      kind: 'voice',
      rightsConfirmedAt: '2026-12-10T10:00:00.000Z',
      fileName: 'voice.wav',
    })
    expect(own).toMatchObject({ kind: 'voice', file: 'voice.wav' })
    expect(await store.list('voices')).toEqual([own])
    const old = await add()
    expect(old.kind).toBeUndefined()
  })
})
