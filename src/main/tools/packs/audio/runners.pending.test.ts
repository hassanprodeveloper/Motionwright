import { randomUUID } from 'node:crypto'
import { mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { fakeRunCtx } from '../studio/fakes'
import { fakeRunnerDeps, fakeTranscriber, libraryElements } from './fakes'
import {
  MUSIC_STEP,
  RECORDING_STEP,
  VOICE_STEP,
  createMusicRunner,
  createRecordingRunner,
  createVoiceoverRunner,
} from './runners'
import { VoiceoverTimings } from './schemas'
import { NO_WHISPER_WARNING } from './use-recording'

const dir = () => mkdtemp(join(tmpdir(), 'mw-audio-'))
const timingsOf = async (files: string[]) =>
  VoiceoverTimings.parse(
    JSON.parse(await readFile(files.find((f) => f.endsWith('timings.json')) ?? '', 'utf8')),
  )
/** Library with real files in `d`. */
const library = async (d: string) => {
  const els = libraryElements(d)
  for (const e of els) await writeFile(e.file, 'RIFF')
  return els
}

describe('audio job runners (spec 052)', () => {
  it('AC-18: voiceover speaks, creates an audio output with wav + timings and summarises sentence times', async () => {
    const calls: string[] = []
    const runner = createVoiceoverRunner(fakeRunnerDeps(calls))
    const { ctx, steps, outputs } = fakeRunCtx(await dir())
    const lines = [{ text: 'Hello there.' }, { text: 'Welcome to the launch.', delivery: 'upbeat' }]
    const payload = runner.payload.parse({
      sessionId: randomUUID(),
      title: 'Launch narration',
      lines,
      voice: 'af_heart',
      speed: 1.1,
    })
    const result = await runner.run(payload, ctx)
    expect(calls).toEqual(['speak:af_heart:1.1'])
    expect(steps.some((s) => s.step === VOICE_STEP)).toBe(true)
    const made = (await outputs.list())[0]
    expect(made).toMatchObject({ kind: 'audio', title: 'Launch narration' })
    expect(result.handles[0]).toEqual({ outputId: made?.id, versionId: 'v1' })
    const files = outputs.added[0]?.files ?? []
    expect(files.map((f) => basename(f)).sort()).toEqual(['timings.json', 'voiceover.wav'])
    const t = await timingsOf(files)
    expect(t.seconds).toBe(4)
    expect(t.precision).toBe('sentence')
    expect(t.words.length).toBeGreaterThan(0)
    expect(result.summary).toMatch(/4(\.0)? s/)
    expect(result.summary).toContain('Welcome to the launch.')
  })

  it('AC-18: fails with a plain message when the voice module is missing', async () => {
    const runner = createVoiceoverRunner(fakeRunnerDeps([], { voice: async () => undefined }))
    const { ctx } = fakeRunCtx(await dir())
    const payload = runner.payload.parse({
      sessionId: randomUUID(),
      title: 'V',
      script: 'Hi.',
      voice: 'af_heart',
      speed: 1,
    })
    await expect(runner.run(payload, ctx)).rejects.toThrow(/voice module/i)
  })

  it('AC-34: a recording keeps its extension; with Whisper it gets word timings; without it, sentence timing from the script and a warning', async () => {
    const d = await dir()
    const elements = await library(d)
    const payload = {
      sessionId: randomUUID(),
      title: 'My take',
      recording: { id: 'rec-1', kind: 'voice' },
      script: 'Hello there. Welcome.',
    }
    const withWhisper = createRecordingRunner(
      fakeRunnerDeps([], { transcriber: async () => fakeTranscriber }),
    )
    const a = fakeRunCtx(d, { kind: 'audio.recording' }, { elements })
    const ra = await withWhisper.run(withWhisper.payload.parse(payload), a.ctx)
    expect(a.steps.some((s) => s.step === RECORDING_STEP)).toBe(true)
    expect(a.outputs.added[0]?.files.map((f) => basename(f)).sort()).toEqual([
      'recording.m4a',
      'timings.json',
    ])
    expect((await timingsOf(a.outputs.added[0]?.files ?? [])).precision).toBe('word')
    expect(ra.summary).not.toContain(NO_WHISPER_WARNING)
    const without = createRecordingRunner(fakeRunnerDeps())
    const b = fakeRunCtx(d, { kind: 'audio.recording' }, { elements })
    const rb = await without.run(without.payload.parse(payload), b.ctx)
    const tb = await timingsOf(b.outputs.added[0]?.files ?? [])
    expect(tb).toMatchObject({ precision: 'sentence', seconds: 6 })
    expect(tb.sentences).toHaveLength(2)
    expect(rb.summary).toContain(NO_WHISPER_WARNING)
  })

  it('AC-19: generated music calls the generator with mood, seconds and seed and saves music.wav', async () => {
    const calls: string[] = []
    const runner = createMusicRunner(fakeRunnerDeps(calls))
    const { ctx, steps, outputs } = fakeRunCtx(await dir(), { kind: 'audio.music' })
    const source = { kind: 'generated', mood: 'dramatic', seed: 7 }
    const result = await runner.run(
      runner.payload.parse({ sessionId: randomUUID(), title: 'Score', seconds: 20, source }),
      ctx,
    )
    expect(calls).toEqual(['music:dramatic:20:7'])
    expect(steps.some((s) => s.step === MUSIC_STEP)).toBe(true)
    expect(outputs.added[0]?.files.map((f) => basename(f))).toEqual(['music.wav'])
    expect(result.handles).toHaveLength(1)
  })

  it('AC-19: a library track is resolved through ctx.elements and copied into a new audio output', async () => {
    const d = await dir()
    const runner = createMusicRunner(fakeRunnerDeps())
    const { ctx, outputs } = fakeRunCtx(d, { kind: 'audio.music' }, { elements: await library(d) })
    const source = { kind: 'library', track: { id: 'song-1', kind: 'music' } }
    await runner.run(
      runner.payload.parse({ sessionId: randomUUID(), title: 'Song', seconds: 42, source }),
      ctx,
    )
    expect((await outputs.list())[0]?.kind).toBe('audio')
    expect(outputs.added[0]?.files).toHaveLength(1)
  })
})
