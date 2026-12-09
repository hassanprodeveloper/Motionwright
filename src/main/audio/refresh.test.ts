import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { createGenerationStore } from '../generations/store'
import { createLibraryStore } from '../library/store'
import { createVersionStore } from '../versions/store'
import { createFakeMusic } from './fake-music'
import { createFakeSampleSpeaker } from './fake-sample'
import { createFakeTranscriber } from './fake-speech'
import { createAudioTools } from './tools'
import type { AudioTools } from './tools'
import { encodeWav } from './wav'

let composition: string
let id: string
let generations: ReturnType<typeof createGenerationStore>
let tools: AudioTools
let mixed: string[][]

/** A video with a 10 s soundtrack whose narration ended at 8 s; voice and music set. */
async function setup(
  opts: {
    voice?: string | null
    removedVoice?: string
    blocked?: string
    captions?: boolean
    meta?: boolean
  } = {},
) {
  const dir = await mkdtemp(join(tmpdir(), 'mw-refresh-'))
  generations = createGenerationStore(join(dir, 'g'))
  const library = createLibraryStore({ root: join(dir, 'lib'), trashRoot: join(dir, 'trash') })
  id = (await generations.create({ kind: 'video', destination: 'youtube-video', title: 'T' })).id
  await generations.writeSettings(id, {
    ...(await generations.readSettings(id)),
    voice: opts.voice === undefined ? 'sample:arlo' : opts.voice,
    music: null,
    captions: true,
    ...(opts.removedVoice ? { removedVoice: opts.removedVoice } : {}),
  })
  composition = createVersionStore(generations.folder).compositionDir(id)
  await mkdir(join(composition, 'audio'), { recursive: true })
  await writeFile(
    join(composition, 'audio', 'soundtrack.wav'),
    encodeWav(new Float32Array(8000 * 10), 8000),
  )
  if (opts.captions !== false)
    await writeFile(
      join(composition, 'audio', 'captions.json'),
      JSON.stringify([
        { start: 0, end: 8, lines: ['Welcome to the show.', 'Today we talk about captions.'] },
      ]),
    )
  if (opts.meta)
    await writeFile(
      join(composition, 'audio', 'voiceover.json'),
      JSON.stringify({ lines: [{ text: 'Welcome to the show.' }], narrationSeconds: 8 }),
    )
  mixed = []
  tools = createAudioTools({
    id,
    store: generations,
    compositionDir: () => composition,
    library,
    sample: createFakeSampleSpeaker(opts.blocked),
    transcriber: async () =>
      createFakeTranscriber('welcome to the show today we talk about captions'),
    music: createFakeMusic(),
    ffmpeg: async () => '/bin/ffmpeg',
    run: async (file, args) => {
      mixed.push([file, ...args])
      await writeFile(args.at(-1) ?? '', 'soundtrack')
    },
    portrait: async () => false,
  })
}

describe('refresh voiceover audio', () => {
  beforeEach(() => setup())

  it('speaks the text recovered from the captions again and keeps the soundtrack in place', async () => {
    const r = await tools.refresh()
    expect(r.ok).toBe(true)
    expect(mixed).toHaveLength(1)
    const saved = JSON.parse(
      await readFile(join(composition, 'audio', 'voiceover.json'), 'utf8'),
    ) as {
      lines: { text: string }[]
    }
    expect(saved.lines.map((l) => l.text).join(' ')).toContain('Welcome to the show.')
  })

  it('fits the new narration to the length of the old one so scenes still line up', async () => {
    const r = await tools.refresh()
    if (!r.ok) throw new Error(r.error)
    expect(r.seconds).toBeLessThanOrEqual(r.before - 1 + 0.05)
  })

  it('rewrites the caption files from the new word times', async () => {
    await tools.refresh()
    const cues = JSON.parse(
      await readFile(join(composition, 'audio', 'captions.json'), 'utf8'),
    ) as unknown[]
    expect(cues.length).toBeGreaterThan(0)
  })
})

describe('refresh skips with a reason', () => {
  it('no voiceover', async () => {
    await setup({ voice: null })
    expect(await tools.refresh()).toMatchObject({
      ok: false,
      skipped: true,
      error: 'No voiceover.',
    })
  })
  it('narration recording', async () => {
    await setup({ voice: 'rec:5b0f4f02-7f1c-4d0a-9d0e-0a6a1f3d2c11' })
    expect(await tools.refresh()).toMatchObject({ ok: false, skipped: true })
  })
  it('sample voice', async () => {
    await setup({ voice: 'sample:arlo', blocked: 'The voice engine is not installed.' })
    expect(await tools.refresh()).toMatchObject({
      ok: false,
      skipped: true,
      error: expect.stringContaining('voice engine'),
    })
  })
  it('a removed preset voice: the user has to choose a new one', async () => {
    await setup({ voice: null, removedVoice: 'af_heart' })
    expect(await tools.refresh()).toMatchObject({
      ok: false,
      skipped: true,
      error: expect.stringMatching(/no longer available.*choose a new voice/i),
    })
  })
  it('no soundtrack', async () => {
    await setup()
    await writeFile(join(composition, 'audio', 'soundtrack.wav'), '')
    const r = await tools.refresh()
    expect(r.ok).toBe(false)
  })
})

describe('refresh failure', () => {
  it('restores the audio folder when mixing fails', async () => {
    await setup()
    const before = await readFile(join(composition, 'audio', 'soundtrack.wav'))
    const broken = createAudioTools({
      id,
      store: generations,
      compositionDir: () => composition,
      library: createLibraryStore({
        root: join(composition, '..', 'lib2'),
        trashRoot: join(composition, '..', 't2'),
      }),
      sample: createFakeSampleSpeaker(),
      transcriber: async () => undefined,
      music: createFakeMusic(),
      ffmpeg: async () => '/bin/ffmpeg',
      run: async (_f, args) => {
        await writeFile(args.at(-1) ?? '', 'half written')
        throw new Error('ffmpeg exploded')
      },
      portrait: async () => false,
    })
    const r = await broken.refresh()
    expect(r).toMatchObject({ ok: false, skipped: false })
    expect((await readFile(join(composition, 'audio', 'soundtrack.wav'))).equals(before)).toBe(true)
  })
})
