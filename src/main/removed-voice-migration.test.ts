import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { createBrandStore } from './brand/store'
import { createGenerationStore } from './generations/store'
import { createLibraryService } from './library/service'
import { createLibraryStore } from './library/store'
import { readDetail } from './versions/detail'

/** Old files on disk that name a removed preset voice (spec 038): read as no voice plus a flag, never rewritten silently. */
const tmp = (): Promise<string> => mkdtemp(join(tmpdir(), 'mw-removed-voice-'))
const oldSettings = {
  kind: 'video',
  destination: 'youtube-video',
  description: 'Launch',
  voice: 'af_heart',
  music: 'generated',
  captions: true,
}

describe('removed preset voice in stored data', () => {
  it('generation settings.json: no voice, flagged, and the file is left as it was', async () => {
    const store = createGenerationStore(await tmp())
    const { id } = await store.create({ kind: 'video', destination: 'youtube-video', title: 'T' })
    const file = join(store.folder(id), 'settings.json')
    await writeFile(file, JSON.stringify(oldSettings))
    const s = await store.readSettings(id)
    expect(s).toMatchObject({ voice: null, removedVoice: 'af_heart', captions: true })
    expect(JSON.parse(await readFile(file, 'utf8')).voice).toBe('af_heart')
  })

  it('keeps the flag across a save until a voice is chosen, then clears it', async () => {
    const store = createGenerationStore(await tmp())
    const { id } = await store.create({ kind: 'video', destination: 'youtube-video', title: 'T' })
    await writeFile(join(store.folder(id), 'settings.json'), JSON.stringify(oldSettings))
    await store.writeSettings(id, { ...(await store.readSettings(id)), description: 'Edited' })
    expect((await store.readSettings(id)).removedVoice).toBe('af_heart')
    await store.writeSettings(id, { ...(await store.readSettings(id)), voice: 'sample:arlo' })
    const saved = await store.readSettings(id)
    expect(saved).toMatchObject({ voice: 'sample:arlo' })
    expect(saved.removedVoice).toBeUndefined()
  })

  it('brand kit kit.json: no voice, flagged, and the file is left as it was', async () => {
    const root = await tmp()
    const store = createBrandStore({ root, trashRoot: join(root, '_trash') })
    const kit = await store.create({
      name: 'Acme',
      colors: {
        primary: '#112233',
        secondary: '#445566',
        accent: '#ff5500',
        background: '#ffffff',
        text: '#000000',
      },
      fonts: { heading: { family: 'Inter' }, body: { family: 'Georgia' } },
      style: null,
      voice: null,
      tone: '',
    })
    const file = join(root, kit.id, 'kit.json')
    const raw = JSON.parse(await readFile(file, 'utf8'))
    await writeFile(file, JSON.stringify({ ...raw, voice: { id: 'bf_emma', speed: 1.2 } }))
    const read = await store.get(kit.id)
    expect(read).toMatchObject({ voice: null, removedVoice: 'bf_emma' })
    expect((await store.list())[0]).toMatchObject({ voice: null, removedVoice: 'bf_emma' })
    expect(JSON.parse(await readFile(file, 'utf8')).voice.id).toBe('bf_emma')
  })

  it('version settings snapshot: no voice, flagged', async () => {
    const dir = await tmp()
    await mkdir(dir, { recursive: true })
    await writeFile(join(dir, 'settings.json'), JSON.stringify(oldSettings))
    await writeFile(join(dir, 'audio.json'), JSON.stringify({ voice: 'Heart' }))
    const detail = await readDetail(dir)
    expect(detail.settings).toMatchObject({ voice: null, removedVoice: 'af_heart' })
    expect(detail.audioNames?.voice).toBe('Heart')
  })

  it('library usage counts only recordings, so an old preset adds to nothing', async () => {
    const root = await tmp()
    const store = createLibraryStore({ root: join(root, 'lib'), trashRoot: join(root, 'trash') })
    const generations = createGenerationStore(join(root, 'g'))
    const { id } = await generations.create({
      kind: 'video',
      destination: 'youtube-video',
      title: 'T',
    })
    await writeFile(join(generations.folder(id), 'settings.json'), JSON.stringify(oldSettings))
    const service = createLibraryService({
      store,
      importer: { run: async () => null },
      settingsInUse: async () => [await generations.readSettings(id)],
    })
    expect(await service.usage('voices', crypto.randomUUID())).toEqual({ count: 0 })
  })
})
