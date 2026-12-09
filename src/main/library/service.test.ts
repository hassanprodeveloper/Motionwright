import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { createLibraryService } from './service'
import { createLibraryStore } from './store'

let dir: string
let used: { voice: string | null; music: string | null }[]

async function setup() {
  const store = createLibraryStore({ root: join(dir, 'lib'), trashRoot: join(dir, 'trash') })
  const source = join(dir, 'a.mp3')
  await writeFile(source, 'x')
  const entry = await store.add('voices', { source, name: 'Ana', seconds: 5 })
  const track = await store.add('music', { source, name: 'Loop', seconds: 5 })
  const service = createLibraryService({
    store,
    importer: { run: async () => entry },
    settingsInUse: async () => used,
  })
  return { service, entry, track, store }
}

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'mw-libsvc-'))
  used = []
})

describe('library service', () => {
  it('lists the entries of one library and no presets', async () => {
    const { service } = await setup()
    const view = await service.list('voices')
    expect(view.entries).toHaveLength(1)
    expect('presets' in view).toBe(false)
  })

  it('counts the generations that use an entry', async () => {
    const { service, entry, track } = await setup()
    used = [
      { voice: `rec:${entry.id}`, music: null },
      { voice: null, music: `track:${track.id}` },
      { voice: 'af_heart', music: 'generated' },
    ]
    expect(await service.usage('voices', entry.id)).toEqual({ count: 1 })
    expect(await service.usage('music', track.id)).toEqual({ count: 1 })
    expect(await service.usage('music', entry.id)).toEqual({ count: 0 })
  })

  it('keeps own voices out of the recordings list but counts their use and previews them', async () => {
    const { service, store } = await setup()
    const source = join(dir, 'a.mp3')
    const own = await store.add('voices', { source, name: 'Me', seconds: 9, kind: 'voice' })
    expect((await service.list('voices')).entries.map((e) => e.name)).toEqual(['Ana'])
    used = [{ voice: `own:${own.id}`, music: null }]
    expect(await service.usage('voices', own.id)).toEqual({ count: 1 })
    expect(await service.previewUrl('voices', own.id)).toBe(
      `app-media://library/voices/${own.id}/a.mp3`,
    )
  })

  it('previews through app-media and returns null for a missing entry', async () => {
    const { service, entry } = await setup()
    expect(await service.previewUrl('voices', entry.id)).toBe(
      `app-media://library/voices/${entry.id}/a.mp3`,
    )
    expect(await service.previewUrl('voices', crypto.randomUUID())).toBeNull()
  })

  it('deletes and renames through the store', async () => {
    const { service, entry } = await setup()
    expect((await service.rename('voices', entry.id, 'Bo')).name).toBe('Bo')
    await service.remove('voices', entry.id)
    expect((await service.list('voices')).entries).toEqual([])
  })
})
