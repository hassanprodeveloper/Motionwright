import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { createGenerationStore } from '../generations/store'
import type { GenerationStore } from '../generations/store'
import { createLibraryStore } from '../library/store'
import type { LibraryStore } from '../library/store'
import { createVersionStore } from '../versions/store'
import { createFakeSampleSpeaker, writeFakeNarration } from './fake-sample'
import { createFakeTranscriber } from './fake-speech'
import { createFakeMusic } from './fake-music'
import { createAudioTools } from './tools'
import type { AudioTools } from './tools'
import { createVoiceJobs, type VoiceJobs } from './voice-jobs'

let dir: string
let generations: GenerationStore
let library: LibraryStore
let id: string
let ffmpegCalls: string[][]
let composition: string

type Over = { voice?: boolean; transcriber?: boolean; ffmpeg?: boolean; jobs?: VoiceJobs }

const SCRIPT = 'Welcome to the show. Today we talk about captions.'

async function setup(settings: Record<string, unknown> = {}, over: Over = {}): Promise<AudioTools> {
  const current = await generations.readSettings(id)
  await generations.writeSettings(id, { ...current, ...settings })
  const versions = createVersionStore(generations.folder)
  composition = versions.compositionDir(id)
  return createAudioTools({
    id,
    store: generations,
    compositionDir: () => composition,
    library,
    ...(over.voice === false ? {} : { sample: createFakeSampleSpeaker() }),
    transcriber: async () =>
      over.transcriber === false
        ? undefined
        : createFakeTranscriber('welcome to the show today we talk about captions'),
    music: createFakeMusic(),
    ffmpeg: async () => (over.ffmpeg === false ? undefined : '/bin/ffmpeg'),
    run: async (file, args) => {
      ffmpegCalls.push([file, ...args])
      await writeFile(args.at(-1) ?? '', 'soundtrack')
    },
    portrait: async () => false,
    ...(over.jobs ? { jobs: over.jobs } : {}),
  })
}

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'mw-audiotools-'))
  generations = createGenerationStore(join(dir, 'g'))
  library = createLibraryStore({ root: join(dir, 'lib'), trashRoot: join(dir, 'trash') })
  id = (await generations.create({ kind: 'video', destination: 'youtube-video', title: 'T' })).id
  ffmpegCalls = []
})

const text = (r: { ok: boolean; message?: string; error?: string }): string =>
  r.ok ? (r.message ?? '') : (r.error ?? '')

describe('make_voiceover', () => {
  it('speaks lines written for the ear and reports one time per line', async () => {
    const r = await (
      await setup({ voice: 'sample:arlo' })
    ).call('make_voiceover', {
      lines: [
        { text: "Here's the thing.", delivery: 'warm', pause: 'beat' },
        { text: 'It just works.', delivery: 'emphatic' },
      ],
    })
    expect(r.ok).toBe(true)
    expect(text(r)).toContain("Here's the thing.")
    expect(text(r)).toContain('It just works.')
  })

  it('needs lines or a script', async () => {
    const r = await (await setup()).call('make_voiceover', {})
    expect(r.ok).toBe(false)
  })

  it('is a tool error that says so when no voice is set', async () => {
    const r = await (await setup()).call('make_voiceover', { script: SCRIPT })
    expect(r.ok).toBe(false)
    expect(text(r)).toMatch(/no voice/i)
  })

  it('is a tool error when the voice engine is not available', async () => {
    const tools = await setup({ voice: 'sample:arlo' }, { voice: false })
    const r = await tools.call('make_voiceover', { script: SCRIPT })
    expect(r.ok).toBe(false)
    expect(text(r)).toMatch(/voice engine/i)
  })

  it('speaks, returns the spoken length and sentence times, and builds the soundtrack', async () => {
    const tools = await setup({ voice: 'sample:arlo' })
    const r = await tools.call('make_voiceover', { script: SCRIPT })
    expect(r.ok).toBe(true)
    expect(text(r)).toMatch(/\d+(\.\d+)? s/)
    expect(text(r)).toContain('Welcome to the show.')
    expect(text(r)).toContain('Today we talk about captions.')
    expect(text(r)).toContain('audio/soundtrack.wav')
    expect(ffmpegCalls).toHaveLength(1)
    expect(existsSync(join(composition, 'audio', 'soundtrack.wav'))).toBe(true)
  })

  it('writes caption files from the transcript when captions are on, with the script spelling', async () => {
    const tools = await setup({ voice: 'sample:arlo', captions: true })
    await tools.call('make_voiceover', { script: SCRIPT })
    const cues = JSON.parse(
      await readFile(join(composition, 'audio', 'captions.json'), 'utf8'),
    ) as { lines: string[] }[]
    expect(cues.flatMap((c) => c.lines).join(' ')).toContain('Welcome to the show.')
    expect(await readFile(join(composition, 'audio', 'captions-data.js'), 'utf8')).toMatch(
      /^window\.CAPTIONS = /,
    )
  })

  it('writes no caption files when captions are off', async () => {
    await (
      await setup({ voice: 'sample:arlo', captions: false })
    ).call('make_voiceover', { script: SCRIPT })
    expect(existsSync(join(composition, 'audio', 'captions.json'))).toBe(false)
  })

  it('times captions from the narration itself when no transcriber is installed', async () => {
    const tools = await setup({ voice: 'sample:arlo', captions: true }, { transcriber: false })
    const r = await tools.call('make_voiceover', { script: SCRIPT })
    expect(r.ok).toBe(true)
    expect(existsSync(join(composition, 'audio', 'captions.json'))).toBe(true)
  })

  it('uses a narration recording as-is, ignores the script and transcribes it once', async () => {
    const source = join(dir, 'rec.wav')
    await writeFakeNarration('This is my own recording. Thank you.', source)
    const entry = await library.add('voices', { source, name: 'Mine', seconds: 3 })
    let transcribed = 0
    const base = await setup({ voice: `rec:${entry.id}`, captions: true })
    const tools = createAudioTools({
      id,
      store: generations,
      compositionDir: () => composition,
      library,
      transcriber: async () => ({
        name: 't',
        transcribe: async () => {
          transcribed += 1
          return [
            { text: 'my', start: 0, end: 0.5 },
            { text: 'recording.', start: 0.5, end: 1 },
          ]
        },
      }),
      music: createFakeMusic(),
      ffmpeg: async () => '/bin/ffmpeg',
      run: async (_f, args) => void (await writeFile(args.at(-1) ?? '', 'x')),
      portrait: async () => false,
    })
    void base
    const r = await tools.call('make_voiceover', { script: 'IGNORED SCRIPT' })
    expect(r.ok).toBe(true)
    expect(text(r)).toContain('my recording.')
    expect(text(r)).not.toContain('IGNORED')
    await tools.call('make_voiceover', { script: 'again' })
    expect(transcribed).toBe(1)
    expect((await library.get('voices', entry.id))?.transcript).toHaveLength(2)
  })

  it('is a tool error when ffmpeg is not installed', async () => {
    const tools = await setup({ voice: 'sample:arlo' }, { ffmpeg: false })
    expect(text(await tools.call('make_voiceover', { script: SCRIPT }))).toMatch(
      /render tools|ffmpeg/i,
    )
  })
})

describe('make_music', () => {
  it('is a tool error when no music is chosen', async () => {
    const r = await (await setup()).call('make_music', { seconds: 20 })
    expect(r.ok).toBe(false)
    expect(text(r)).toMatch(/no music/i)
  })

  it('generates music of the requested length and mixes it alone at the music-only level', async () => {
    const tools = await setup({ music: 'generated' })
    const r = await tools.call('make_music', { seconds: 20, mood: 'upbeat' })
    expect(r.ok).toBe(true)
    expect(text(r)).toContain('audio/soundtrack.wav')
    expect(ffmpegCalls[0]?.join(' ')).toContain('music.wav')
  })

  it('mixes under an existing narration', async () => {
    const tools = await setup({ voice: 'sample:arlo', music: 'generated' })
    await tools.call('make_voiceover', { script: SCRIPT })
    await tools.call('make_music', { seconds: 20 })
    const last = ffmpegCalls.at(-1)?.join(' ') ?? ''
    expect(last).toContain('narration.wav')
    expect(last).toContain('music.wav')
  })

  it('refuses to replace a finished soundtrack that had narration the app no longer has', async () => {
    const tools = await setup({ voice: 'sample:arlo', music: 'generated' })
    await mkdir(join(composition, 'audio'), { recursive: true })
    await writeFile(join(composition, 'audio', 'soundtrack.wav'), 'old')
    const r = await tools.call('make_music', { seconds: 20 })
    expect(r.ok).toBe(false)
    expect(text(r)).toMatch(/make_voiceover first/)
  })

  it('uses a track from the library', async () => {
    const source = join(dir, 'song.mp3')
    await writeFile(source, 'x')
    const track = await library.add('music', { source, name: 'Song', seconds: 90 })
    const tools = await setup({ music: `track:${track.id}` })
    const r = await tools.call('make_music', { seconds: 20 })
    expect(r.ok).toBe(true)
    expect(ffmpegCalls[0]?.join(' ')).toContain('song.mp3')
  })
})

describe('make_voiceover as a background job (spec 047)', () => {
  it('returns at once, shows progress, writes the soundtrack later and tells the agent the times', async () => {
    const added: string[] = []
    const patches: Record<string, unknown>[] = []
    const notes: string[] = []
    const jobs = createVoiceJobs()
    const finished = new Promise<void>((resolve) =>
      jobs.attach({
        add: async (_i, b) => void added.push(b.type),
        patch: async (_i, _b, p) => void patches.push(p),
        notify: (_i, t) => (notes.push(t), resolve()),
      }),
    )
    const tools = await setup({ voice: 'sample:arlo' }, { jobs })
    const r = await tools.call('make_voiceover', { script: SCRIPT })
    expect(r.ok).toBe(true)
    expect(text(r)).toMatch(/queued: 2 lines/)
    expect(text(r)).toMatch(/never report this as a failure or a timeout/i)
    expect(added).toEqual(['voiceover'])
    expect(existsSync(join(composition, 'audio', 'soundtrack.wav'))).toBe(false) // not yet: it runs after the call returned
    await finished
    expect(existsSync(join(composition, 'audio', 'soundtrack.wav'))).toBe(true)
    expect(patches.some((p) => p['done'] === 2 && p['total'] === 2)).toBe(true)
    expect(patches.at(-1)).toMatchObject({ state: 'done' })
    expect(notes[0]).toMatch(/Welcome to the show/)
    expect(notes[0]).toMatch(/not from the user/)
  })

  it('keeps music for later while the voiceover is still being made and mixes both when it ends', async () => {
    const jobs = createVoiceJobs()
    const done = new Promise<void>((resolve) =>
      jobs.attach({
        add: async () => undefined,
        patch: async () => undefined,
        notify: () => resolve(),
      }),
    )
    const tools = await setup({ voice: 'sample:arlo', music: 'generated' }, { jobs })
    await tools.call('make_voiceover', { script: SCRIPT })
    const r = await tools.call('make_music', { seconds: 10, mood: 'calm' })
    expect(r.ok).toBe(true)
    expect(text(r)).toMatch(/still being made/)
    await done
    expect(existsSync(join(composition, 'audio', 'soundtrack.wav'))).toBe(true)
    expect(ffmpegCalls.at(-1)?.join(' ')).toMatch(/music/)
  })

  it('reports a failure to the card and the agent without throwing', async () => {
    const jobs = createVoiceJobs()
    const patches: Record<string, unknown>[] = []
    const notes: string[] = []
    const ended = new Promise<void>((resolve) =>
      jobs.attach({
        add: async () => undefined,
        patch: async (_i, _b, p) => void patches.push(p),
        notify: (_i, t) => (notes.push(t), resolve()),
      }),
    )
    const tools = await setup({ voice: 'sample:arlo' }, { jobs, ffmpeg: false })
    expect((await tools.call('make_voiceover', { script: SCRIPT })).ok).toBe(true)
    await ended
    expect(patches.at(-1)).toMatchObject({ state: 'failed' })
    expect(notes[0]).toMatch(/could not be finished/)
  })
})
