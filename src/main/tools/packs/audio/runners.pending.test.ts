import { randomUUID } from 'node:crypto'
import { mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { fakeRunCtx } from '../studio/fakes'
import { fakeRunnerDeps, fakeTranscriber, libraryElements } from './fakes'
import { RECORDING_STEP, VOICE_STEP, createRecordingRunner, createVoiceoverRunner } from './runners'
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

  it('AC-34: the length comes from the element; without Whisper and without a script, precision is none', async () => {
    const d = await dir()
    const elements = await library(d)
    const runner = createRecordingRunner(fakeRunnerDeps())
    const c = fakeRunCtx(d, { kind: 'audio.recording' }, { elements })
    const payload = {
      sessionId: randomUUID(),
      title: 'Take',
      recording: { id: 'rec-1', kind: 'voice' },
    }
    const res = await runner.run(runner.payload.parse(payload), c.ctx)
    const t = await timingsOf(c.outputs.added[0]?.files ?? [])
    expect(t).toMatchObject({
      precision: 'none',
      seconds: elements[0]?.seconds,
      sentences: [],
      words: [],
    })
    expect(res.summary).toContain(NO_WHISPER_WARNING)
  })
})
