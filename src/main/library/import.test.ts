import { mkdtemp, readFile, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { createImporter } from './import'
import { parseProbe } from './probe'
import { createLibraryStore } from './store'

let dir: string

async function setup(opts: {
  file?: string
  bytes?: number
  probe?: { seconds: number; hasAudio: boolean }
  cancel?: boolean
}) {
  const file = join(dir, opts.file ?? 'voice.mp3')
  await writeFile(file, 'x')
  const store = createLibraryStore({ root: join(dir, 'lib'), trashRoot: join(dir, 'trash') })
  const importer = createImporter({
    store,
    pickFile: async () => (opts.cancel ? undefined : file),
    probe: async () => opts.probe ?? { seconds: 30, hasAudio: true },
    sizeOf: async () => opts.bytes ?? 1000,
  })
  return { file, store, importer }
}

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'mw-imp-'))
})

describe('library import', () => {
  it('copies an accepted file, names it from the file name and leaves the original', async () => {
    const { importer, store, file } = await setup({ file: 'My Voice.mp3' })
    const entry = await importer.run('voices')
    expect(entry?.name).toBe('My Voice')
    expect(entry?.seconds).toBe(30)
    expect(await readFile(file, 'utf8')).toBe('x')
    expect(await store.list('voices')).toHaveLength(1)
    expect((await stat(store.filePath('voices', entry!))).isFile()).toBe(true)
  })

  it('returns null when the dialog is cancelled', async () => {
    const { importer } = await setup({ cancel: true })
    expect(await importer.run('voices')).toBeNull()
  })

  it('rejects an unsupported type with a plain reason', async () => {
    const { importer } = await setup({ file: 'clip.mov' })
    await expect(importer.run('music')).rejects.toThrow(/mp3, wav, m4a, ogg or flac/)
  })

  it('rejects files over 200 MB', async () => {
    const { importer } = await setup({ bytes: 201 * 1024 * 1024 })
    await expect(importer.run('music')).rejects.toThrow(/200 MB/)
  })

  it('rejects narration over 15 minutes and music over 20 minutes', async () => {
    const long = await setup({ probe: { seconds: 16 * 60, hasAudio: true } })
    await expect(long.importer.run('voices')).rejects.toThrow(/15 minutes/)
    const music = await setup({ probe: { seconds: 16 * 60, hasAudio: true } })
    expect(await music.importer.run('music')).not.toBeNull()
    const longer = await setup({ probe: { seconds: 21 * 60, hasAudio: true } })
    await expect(longer.importer.run('music')).rejects.toThrow(/20 minutes/)
  })

  it('rejects a file without an audio stream', async () => {
    const { importer } = await setup({ probe: { seconds: 0, hasAudio: false } })
    await expect(importer.run('voices')).rejects.toThrow(/no audio/)
  })
})

describe('parseProbe', () => {
  it('reads the duration and whether an audio stream exists', () => {
    const out = JSON.stringify({
      format: { duration: '12.34' },
      streams: [{ codec_type: 'audio' }],
    })
    expect(parseProbe(out)).toEqual({ seconds: 12.34, hasAudio: true })
    expect(parseProbe(JSON.stringify({ format: {}, streams: [{ codec_type: 'video' }] }))).toEqual({
      seconds: 0,
      hasAudio: false,
    })
    expect(parseProbe('garbage')).toEqual({ seconds: 0, hasAudio: false })
  })
})
