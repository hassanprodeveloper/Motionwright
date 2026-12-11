import { copyFile, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { ScriptLine } from '../schemas'
import type { NarrationProgress } from './assemble'
import { narrate } from './narrate'
import { CloneError, takeFile } from './port'
import type { CloneVoicePort } from './port'
import { PostError } from './post'
import { speechSeconds, synthSpeech } from './synthetic-speech'
import { encodeWav, readWav } from './wav-read'

const RATE = 44100
let dir = ''
beforeEach(async () => void (dir = await mkdtemp(join(tmpdir(), 'mw-narrate-'))))
afterEach(() => rm(dir, { recursive: true, force: true }))

/** A port that writes speech-like takes; `clip` lists the take numbers that come out distorted. */
function port(opts: { clip?: number[]; calls?: { n: number } } = {}): CloneVoicePort {
  return {
    name: 'synthetic',
    status: async () => ({ installed: true, healthy: true }),
    speak: async (r) => {
      if (opts.calls) opts.calls.n += 1
      const total = r.lines.length * r.takes
      let done = 0
      const lines: Awaited<ReturnType<CloneVoicePort['speak']>>['lines'] = []
      for (const line of r.lines) {
        const takes = []
        for (let take = 1; take <= r.takes; take += 1) {
          const seconds = speechSeconds(line.text) + 0.35
          const level = opts.clip?.includes(take) ? 1.5 : 0.4
          const file = takeFile(r.outDir, line.id, take)
          await writeFile(file, encodeWav(synthSpeech({ seconds, rate: RATE, level }), RATE))
          takes.push({ file, seconds, seed: r.seed + take })
          done += 1
          r.onProgress?.({ lineId: line.id, take, done, total })
          if (r.signal?.aborted) throw new CloneError('Cancelled', 'Speaking was cancelled.')
        }
        lines.push({ id: line.id, takes })
      }
      return { lines }
    },
  }
}
const run = async (_f: string, args: string[]): Promise<void> =>
  copyFile(args[args.indexOf('-i') + 1] ?? '', args.at(-1) ?? '')
const ffmpeg = async (): Promise<string> => '/tools/ffmpeg'

const LINES: ScriptLine[] = [
  { text: 'Welcome back to the show.', pause: 'short' },
  { text: 'Today we look at three simple ideas.', pause: 'long' },
  { text: 'Let us begin.', delivery: 'calm' },
]
const base = () => ({ lines: LINES, reference: 'ref.wav', workDir: dir, seed: 7 })

describe('narrate', () => {
  it('returns one sentence per line with the planned pauses between them', async () => {
    const out = await narrate(base(), { port: port(), ffmpeg, run })
    expect(out.sentences.map((s) => s.text)).toEqual([
      'Welcome back to the show.',
      'Today we look at three simple ideas.',
      "Let's begin.",
    ])
    const [a, b, c] = out.sentences
    expect(a!.start).toBe(0)
    expect(b!.start - a!.end).toBeCloseTo(0.26, 2) // short
    expect(c!.start - b!.end).toBeCloseTo(0.8, 2) // long
    expect(out.seconds).toBeCloseTo(c!.end, 2) // no gap after the last line: the runner adds it
    const wav = readWav(await readFile(out.file))
    expect(wav.seconds).toBeCloseTo(out.seconds, 2)
    expect(wav.rate).toBe(RATE)
    expect(out.degraded).toBe(false)
  })

  it('speaks two takes per piece and keeps the clean one', async () => {
    const out = await narrate(base(), { port: port({ clip: [1] }), ffmpeg, run })
    expect(out.degraded).toBe(false)
    expect(await readdir(join(dir, 'takes'))).toHaveLength(6)
  })

  it('marks the part degraded when every take of a line fails the checks', async () => {
    const out = await narrate(base(), { port: port({ clip: [1, 2] }), ffmpeg, run })
    expect(out.degraded).toBe(true)
  })

  it('reports progress through the three phases', async () => {
    const events: NarrationProgress[] = []
    await narrate({ ...base(), onProgress: (e) => events.push(e) }, { port: port(), ffmpeg, run })
    expect([...new Set(events.map((e) => e.phase))]).toEqual(['speaking', 'checking', 'assembling'])
    expect(events[0]).toMatchObject({ phase: 'speaking', unit: 1, units: 3, take: 1, takes: 2 })
  })

  it('applies the pace to every cleaned line', async () => {
    const seen: string[] = []
    const record = async (f: string, args: string[]): Promise<void> => {
      seen.push(args[args.indexOf('-af') + 1] ?? '')
      await run(f, args)
    }
    await narrate({ ...base(), pace: 1.2 }, { port: port(), ffmpeg, run: record })
    expect(seen).toHaveLength(3)
    for (const f of seen) expect(f.endsWith('atempo=1.2')).toBe(true)
  })

  it('fails with a typed error before speaking when ffmpeg is missing', async () => {
    const calls = { n: 0 }
    const error = await narrate(base(), {
      port: port({ calls }),
      ffmpeg: async () => undefined,
      run,
    }).catch((e: unknown) => e)
    expect(error).toBeInstanceOf(PostError)
    expect(calls.n).toBe(0)
  })

  it('keeps finished takes after a cancel so a retry only speaks the rest', async () => {
    const controller = new AbortController()
    const error = await narrate(
      {
        ...base(),
        signal: controller.signal,
        onProgress: (e) => e.phase === 'speaking' && e.done === 2 && controller.abort(),
      },
      { port: port(), ffmpeg, run },
    ).catch((e: unknown) => e)
    expect(error).toMatchObject({ code: 'Cancelled' })
    expect((await readdir(join(dir, 'takes'))).length).toBeGreaterThanOrEqual(2)
    expect(await readdir(dir)).not.toContain('narration.wav')
  })

  it('retries after a crash and gives up after three runs without a new take', async () => {
    let calls = 0
    const crashing: CloneVoicePort = {
      name: 'crashing',
      status: async () => ({ installed: true, healthy: true }),
      speak: async (r) => {
        calls += 1
        if (calls === 1) throw new CloneError('EngineFailed', 'The engine crashed.')
        return port().speak(r)
      },
    }
    expect((await narrate(base(), { port: crashing, ffmpeg, run })).sentences).toHaveLength(3)
    const dead: CloneVoicePort = {
      ...crashing,
      speak: async () => Promise.reject(new CloneError('EngineFailed', 'It never starts.')),
    }
    const error = await narrate(base(), { port: dead, ffmpeg, run }).catch((e: unknown) => e)
    expect(error).toMatchObject({ code: 'EngineFailed' })
  })

  it('keeps a long line as one sentence even when it is spoken in pieces', async () => {
    const long: ScriptLine[] = [
      {
        text: 'We built this over many long months, and every single part of it was tested twice.',
      },
    ]
    const out = await narrate({ ...base(), lines: long }, { port: port(), ffmpeg, run })
    expect(out.sentences).toHaveLength(1)
    expect(out.sentences[0]?.end).toBeCloseTo(out.seconds, 2)
  })
})
