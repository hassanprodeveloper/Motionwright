import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { basename, dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { fakeCtx } from '../studio/fakes'
import { NO_TIMES_ERROR, NO_TIMES_FIX, SENTENCE_CAPTIONS_WARNING, captions } from './captions'
import { buildCues } from './cues'
import { Cue } from './schemas'
import type { VoiceoverTimings, Word } from './schemas'

/** Words spaced `step` seconds apart, each `len` long. */
const words = (text: string, step = 0.4, len = 0.3): Word[] =>
  text.split(' ').map((t, i) => ({ text: t, start: i * step, end: i * step + len }))
type Ctx = Awaited<ReturnType<typeof fakeCtx>>

/** An audio output whose v1 holds voiceover.wav + timings.json. */
async function audioOutput(ctx: Ctx, timings: VoiceoverTimings) {
  const src = join(ctx.sessionDir, 'src')
  await mkdir(src, { recursive: true })
  const files = [join(src, 'voiceover.wav'), join(src, 'timings.json')]
  await writeFile(files[0] ?? '', 'RIFF')
  await writeFile(files[1] ?? '', JSON.stringify(timings))
  const out = await ctx.outputs.create({
    sessionId: ctx.session.id,
    kind: 'audio',
    title: 'VO',
    files,
  })
  for (const rel of out.versions[0]?.files ?? []) {
    const abs = ctx.outputs.absolutePath(ctx.session.id, out.id, rel)
    await mkdir(dirname(abs), { recursive: true })
    await writeFile(abs, await readFile(join(src, basename(rel))))
  }
  ctx.outputs.added.length = 0
  return out
}

describe('buildCues (spec 052, carried over from spec 008)', () => {
  it('AC-21: at most two lines of 32 characters, 24 on portrait', () => {
    const text =
      'The quick brown fox jumps over the lazy dog while the band plays on and on forever'
    for (const [portrait, max] of [
      [false, 32],
      [true, 24],
    ] as const)
      for (const c of buildCues(words(text), { portrait })) {
        expect(Cue.safeParse(c).success).toBe(true)
        for (const l of c.lines) expect(l.length).toBeLessThanOrEqual(max)
      }
  })

  it('AC-21: cues last 0.8-3.5 s without overlapping, and split at sentence ends first', () => {
    for (const c of buildCues(words('one two three four five six seven eight nine ten', 1, 0.9), {
      portrait: false,
    }))
      expect(c.end - c.start).toBeLessThanOrEqual(3.5 + 1e-9)
    const short = buildCues(words('Hi there. Yes. Go now. Okay then. Fine.', 0.5, 0.2), {
      portrait: false,
    })
    short.forEach((c, i) => {
      expect(c.end - c.start).toBeGreaterThanOrEqual(0.8 - 1e-9)
      const next = short[i + 1]
      if (next) expect(c.end).toBeLessThanOrEqual(next.start + 1e-9)
    })
    const two = buildCues(words('Welcome to the show. Today we talk about captions.', 0.5, 0.4), {
      portrait: false,
    })
    expect(two[0]?.lines.join(' ')).toBe('Welcome to the show.')
  })
})

describe('audio_captions (spec 052)', () => {
  it('AC-20: adds captions.json to a new version of the audio output, portrait lines for a Short', async () => {
    const ctx = await fakeCtx()
    const w = words('Welcome to the show. Today we talk about captions.', 0.5, 0.4)
    const out = await audioOutput(ctx, { seconds: 6, sentences: [], words: w, precision: 'word' })
    const res = await captions.run(
      captions.input.parse({ audioOutputId: out.id, destination: 'youtube-short' }),
      ctx,
    )
    if (res.status !== 'ok') return expect.fail(res.status)
    expect(res.handles).toEqual([{ outputId: out.id, versionId: 'v2' }])
    const files = ctx.outputs.added[0]?.files ?? []
    expect(files.map((f) => basename(f)).sort()).toEqual([
      'captions.json',
      'timings.json',
      'voiceover.wav',
    ])
    const cues = Cue.array().parse(
      JSON.parse(await readFile(files.find((f) => f.endsWith('captions.json')) ?? '', 'utf8')),
    )
    expect(cues.length).toBeGreaterThan(1)
    for (const c of cues) for (const l of c.lines) expect(l.length).toBeLessThanOrEqual(24)
    expect(res.summary).not.toContain(SENTENCE_CAPTIONS_WARNING)
  })

  it('AC-20: voiceover-shaped timings (sentence precision, estimated words) still carry the warning', async () => {
    const ctx = await fakeCtx()
    const sentences = [
      { text: 'Hello there.', start: 0, end: 1.5 },
      { text: 'Welcome to the launch.', start: 1.8, end: 4 },
    ]
    const w = words('Hello there. Welcome to the launch.', 0.6, 0.5)
    const out = await audioOutput(ctx, { seconds: 4, sentences, words: w, precision: 'sentence' })
    const res = await captions.run(captions.input.parse({ audioOutputId: out.id }), ctx)
    if (res.status !== 'ok') return expect.fail(res.status)
    expect(res.summary).toContain(SENTENCE_CAPTIONS_WARNING)
  })

  it('AC-20: precision none is an error with a fix (pass the script or install Whisper)', async () => {
    const ctx = await fakeCtx()
    const out = await audioOutput(ctx, { seconds: 6, sentences: [], words: [], precision: 'none' })
    const res = await captions.run(captions.input.parse({ audioOutputId: out.id }), ctx)
    expect(res).toEqual({ status: 'error', error: NO_TIMES_ERROR, fix: NO_TIMES_FIX })
    expect(ctx.outputs.added).toHaveLength(0)
  })

  it('AC-20: an audio output without timings, or an unknown output, is an error', async () => {
    const ctx = await fakeCtx()
    const song = join(ctx.sessionDir, 'music.wav')
    await writeFile(song, 'RIFF')
    const music = await ctx.outputs.create({
      sessionId: ctx.session.id,
      kind: 'audio',
      title: 'Music',
      files: [song],
    })
    for (const id of [music.id, crypto.randomUUID()])
      expect((await captions.run(captions.input.parse({ audioOutputId: id }), ctx)).status).toBe(
        'error',
      )
  })
})
