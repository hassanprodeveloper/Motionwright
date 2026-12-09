import { existsSync } from 'node:fs'
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createGenerationStore } from '../generations/store'
import { createLibraryStore } from '../library/store'
import { createVersionStore } from '../versions/store'
import { VOICE_PACK_BIN, samplePath, voicePackDir } from '../voices/pack'
import type { CloneStatus } from './clone-port'
import { createFakeClone } from './fake-clone'
import { createFakeTranscriber } from './fake-speech'
import { createFakeMusic } from './fake-music'
import { createSampleSpeaker } from './sample-speaker'
import { createAudioTools } from './tools'
import { encodeWav } from './wav'

let dir = ''
let composition = ''
let calls: string[][] = []
const SCRIPT = 'Welcome to the show. Today we talk about captions.'

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'mw-sample-tools-'))
  calls = []
})
afterEach(() => rm(dir, { recursive: true, force: true }))

async function installPack(): Promise<void> {
  await mkdir(voicePackDir(dir), { recursive: true })
  await writeFile(join(voicePackDir(dir), VOICE_PACK_BIN), 'x')
  const file = samplePath(dir, 'arlo') ?? ''
  await mkdir(dirname(file), { recursive: true })
  await writeFile(file, 'RIFF')
}

async function setup(
  over: { pack?: boolean; engine?: CloneStatus; settings?: Record<string, unknown> } & {
    signal?: AbortSignal
    onProgress?: (label: string) => void
  } = {},
) {
  if (over.pack !== false) await installPack()
  const generations = createGenerationStore(join(dir, 'g'))
  const id = (await generations.create({ kind: 'video', destination: 'youtube-video', title: 'T' }))
    .id
  const current = await generations.readSettings(id)
  await generations.writeSettings(id, { ...current, voice: 'sample:arlo', ...over.settings })
  composition = createVersionStore(generations.folder).compositionDir(id)
  const port = {
    ...createFakeClone(),
    status: async () => over.engine ?? { installed: true as const, healthy: true as const },
  }
  const run = async (_f: string, args: string[]): Promise<void> => {
    calls.push(args)
    const input = args[args.indexOf('-i') + 1] ?? ''
    // a cleaned line is a copy of its take; the soundtrack mix only needs some file
    if (input.endsWith('.wav') && args.includes('-ar')) await copyFile(input, args.at(-1) ?? '')
    else await writeFile(args.at(-1) ?? '', 'soundtrack')
  }
  return createAudioTools({
    id,
    store: generations,
    compositionDir: () => composition,
    library: createLibraryStore({ root: join(dir, 'lib'), trashRoot: join(dir, 'trash') }),
    voice: async () => undefined, // no preset module: sample voices must not need it
    transcriber: async () =>
      createFakeTranscriber('welcome to the show today we talk about captions'),
    music: createFakeMusic(),
    ffmpeg: async () => '/bin/ffmpeg',
    run,
    portrait: async () => false,
    sample: createSampleSpeaker({ toolsDir: dir, port, ffmpeg: async () => '/bin/ffmpeg', run }),
    ...(over.signal ? { signal: over.signal } : {}),
    ...(over.onProgress ? { onProgress: over.onProgress } : {}),
  })
}

const text = (r: { ok: boolean; message?: string; error?: string }): string =>
  r.ok ? (r.message ?? '') : (r.error ?? '')

describe('make_voiceover with a sample voice', () => {
  it('speaks through the cloned voice, then does the same steps as a preset', async () => {
    const tools = await setup({ settings: { captions: true } })
    const r = await tools.call('make_voiceover', {
      lines: [{ text: 'Welcome to the show.' }, { text: 'Today we talk about captions.' }],
    })
    expect(r.ok).toBe(true)
    expect(text(r)).toMatch(/Spoken length: \d/)
    expect(text(r)).toContain('Welcome to the show.')
    expect(text(r)).toContain('audio/soundtrack.wav')
    expect(existsSync(join(composition, 'audio', 'soundtrack.wav'))).toBe(true)
    // word times come from transcribing the narration, as with presets
    expect(await readFile(join(composition, 'audio', 'captions-data.js'), 'utf8')).toMatch(
      /CAPTIONS/,
    )
  })

  it('accepts a plain script too', async () => {
    const r = await (await setup()).call('make_voiceover', { script: SCRIPT })
    expect(r.ok).toBe(true)
  })

  it('tells the agent to have the user install the voice pack', async () => {
    const r = await (await setup({ pack: false })).call('make_voiceover', { script: SCRIPT })
    expect(r.ok).toBe(false)
    expect(text(r)).toMatch(/voice pack.*Setup/i)
    expect(existsSync(join(composition, 'audio', 'soundtrack.wav'))).toBe(false)
  })

  it('tells the agent to have the user install the voice engine, with its size', async () => {
    const r = await (
      await setup({ engine: { installed: false } })
    ).call('make_voiceover', {
      script: SCRIPT,
    })
    expect(r.ok).toBe(false)
    expect(text(r)).toMatch(/voice engine.*3\.5 GB.*Setup/i)
  })

  it('reports live labels and stops when the chat turn is cancelled', async () => {
    const controller = new AbortController()
    const labels: string[] = []
    const tools = await setup({
      signal: controller.signal,
      onProgress: (l) => {
        labels.push(l)
        if (/take 1 of 2/.test(l)) controller.abort()
      },
    })
    const r = await tools.call('make_voiceover', { script: SCRIPT })
    expect(labels[0]).toMatch(/older computers/)
    expect(labels.some((l) => /Speaking line 1 of \d+ in the .* voice, take 1 of 2/.test(l))).toBe(
      true,
    )
    expect(r.ok).toBe(false)
    expect(text(r)).toMatch(/cancelled/i)
    expect(existsSync(join(composition, 'audio', 'soundtrack.wav'))).toBe(false)
  })
})

describe('refresh with a sample voice', () => {
  async function video(over: Parameters<typeof setup>[0] = {}) {
    const tools = await setup(over)
    await mkdir(join(composition, 'audio'), { recursive: true })
    await writeFile(
      join(composition, 'audio', 'soundtrack.wav'),
      encodeWav(new Float32Array(8000 * 10), 8000),
    )
    await writeFile(
      join(composition, 'audio', 'captions.json'),
      JSON.stringify([
        { start: 0, end: 4, lines: ['Welcome to the show.', 'Today we talk about captions.'] },
      ]),
    )
    return tools
  }
  it('speaks the narration again through the cloned voice and fits the old length', async () => {
    const r = await (await video()).refresh()
    expect(r).toMatchObject({ ok: true })
    // the fake speaks 0.35 s per word: the pace argument reaches the clean-up step
    expect(calls.some((a) => (a[a.indexOf('-af') + 1] ?? '').includes('atempo'))).toBe(true)
  })
  it('is skipped with the reason when the engine is missing', async () => {
    const r = await (await video({ engine: { installed: false } })).refresh()
    expect(r).toMatchObject({
      ok: false,
      skipped: true,
      error: expect.stringMatching(/voice engine/i),
    })
  })
  it('is skipped with the reason when the voice pack is missing', async () => {
    const r = await (await video({ pack: false })).refresh()
    expect(r).toMatchObject({
      ok: false,
      skipped: true,
      error: expect.stringMatching(/voice pack/i),
    })
  })
})
