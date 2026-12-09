import { copyFile, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { ScriptLine } from '@shared/audio'
import { speakCloned } from './clone-narration'
import type { NarrationProgress } from './clone-narration'
import { CloneError, takeFile } from './clone-port'
import type { CloneVoicePort } from './clone-port'
import { PostError } from './post'
import { speechSeconds, synthSpeech } from './synthetic-speech'
import { encodeWav, readWav } from './wav'

const RATE = 44100
let dir = ''
beforeEach(async () => void (dir = await mkdtemp(join(tmpdir(), 'mw-clone-'))))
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
const base = () => ({ lines: LINES, voice: { reference: 'ref.wav' }, workDir: dir, seed: 7 })

describe('speakCloned', () => {
  it('returns the preset voice shape with one sentence per line and gaps between them', async () => {
    const out = await speakCloned(base(), { port: port(), ffmpeg, run })
    expect(out.sentences.map((s) => s.text)).toEqual([
      'Welcome back to the show.',
      'Today we look at three simple ideas.',
      "Let's begin.", // the spoken form, as in the preset path
    ])
    const [a, b, c] = out.sentences
    expect(a!.start).toBe(0)
    expect(b!.start - a!.end).toBeCloseTo(0.2, 2) // short
    expect(c!.start - b!.end).toBeCloseTo(0.8, 2) // long
    expect(out.seconds).toBeCloseTo(c!.end, 2) // no gap after the last line
    const wav = readWav(await readFile(out.file))
    expect(wav.seconds).toBeCloseTo(out.seconds, 2)
    expect(wav.rate).toBe(RATE)
    expect(out.report.degraded).toBe(false)
  })

  it('uses two takes by default, reports the take used, and keeps every take', async () => {
    const out = await speakCloned(base(), { port: port({ clip: [1] }), ffmpeg, run })
    expect(out.report.pieces).toHaveLength(3)
    for (const p of out.report.pieces) {
      expect(p.take).toBe(2)
      expect(p.takes).toHaveLength(2)
      expect(p.takes[0]?.failures).toContain('clipped')
    }
    expect(await readdir(join(dir, 'takes'))).toHaveLength(6)
  })

  it('marks a line degraded when every take fails', async () => {
    const out = await speakCloned(base(), { port: port({ clip: [1, 2] }), ffmpeg, run })
    expect(out.report.degraded).toBe(true)
    expect(out.report.pieces[0]).toMatchObject({ degraded: true, reasons: ['clipped'] })
  })

  it('reports progress through the three phases', async () => {
    const events: NarrationProgress[] = []
    await speakCloned(
      { ...base(), onProgress: (e) => events.push(e) },
      { port: port(), ffmpeg, run },
    )
    const phases = [...new Set(events.map((e) => e.phase))]
    expect(phases).toEqual(['speaking', 'checking', 'assembling'])
    expect(events.at(-1)).toMatchObject({ phase: 'assembling', done: 2, total: 3 })
    expect(events[0]).toMatchObject({ phase: 'speaking', lineId: 'u001' })
  })

  it('tells which piece and take is being spoken, for the live label', async () => {
    const events: NarrationProgress[] = []
    await speakCloned(
      { ...base(), onProgress: (e) => events.push(e) },
      { port: port(), ffmpeg, run },
    )
    const speaking = events.filter((e) => e.phase === 'speaking')
    expect(speaking[0]).toMatchObject({ unit: 1, units: 3, take: 1, takes: 2 })
    expect(speaking.at(-1)).toMatchObject({ unit: 3, units: 3, take: 2, takes: 2 })
    expect(events.find((e) => e.phase === 'checking')).toMatchObject({ unit: 1, units: 3 })
  })

  it('applies a pace to every cleaned line (refresh fits the old length)', async () => {
    const seen: string[] = []
    const record = async (f: string, args: string[]): Promise<void> => {
      seen.push(args[args.indexOf('-af') + 1] ?? '')
      await run(f, args)
    }
    await speakCloned({ ...base(), pace: 1.2 }, { port: port(), ffmpeg, run: record })
    expect(seen).toHaveLength(3)
    for (const f of seen) expect(f.endsWith('atempo=1.2')).toBe(true)
  })

  it('fails with a typed error before speaking when ffmpeg is missing', async () => {
    const calls = { n: 0 }
    const error = await speakCloned(base(), {
      port: port({ calls }),
      ffmpeg: async () => undefined,
      run,
    }).catch((e: unknown) => e)
    expect(error).toBeInstanceOf(PostError)
    expect(calls.n).toBe(0)
  })

  it('cancels at any stage and leaves no partial files', async () => {
    const controller = new AbortController()
    const error = await speakCloned(
      {
        ...base(),
        signal: controller.signal,
        onProgress: (e) => e.phase === 'speaking' && e.done === 2 && controller.abort(),
      },
      { port: port(), ffmpeg, run },
    ).catch((e: unknown) => e)
    expect(error).toMatchObject({ code: 'Cancelled' })
    expect(await readdir(dir)).toEqual([])

    const late = new AbortController()
    const error2 = await speakCloned(
      { ...base(), signal: late.signal, onProgress: (e) => e.phase === 'checking' && late.abort() },
      { port: port(), ffmpeg, run },
    ).catch((e: unknown) => e)
    expect(error2).toMatchObject({ code: 'Cancelled' })
    expect(await readdir(dir)).toEqual([])
  })

  it('keeps a long line as one sentence even when it is spoken in pieces', async () => {
    const long: ScriptLine[] = [
      {
        text: 'We built this over many long months, and every single part of it was tested twice.',
      },
    ]
    const out = await speakCloned({ ...base(), lines: long }, { port: port(), ffmpeg, run })
    expect(out.report.pieces.length).toBeGreaterThan(1)
    expect(out.sentences).toHaveLength(1)
    expect(out.sentences[0]?.end).toBeCloseTo(out.seconds, 2)
  })

  describe('resumable (background voiceover, spec 047)', () => {
    /** Fails the first run after `after` takes, like an engine that crashed; later runs only speak what is missing. */
    function flaky(after: number, spoken: string[]): CloneVoicePort {
      const inner = port()
      let run = 0
      return {
        ...inner,
        speak: async (r) => {
          run += 1
          const todo = r.lines.flatMap((l) =>
            Array.from({ length: r.takes }, (_, t) => takeFile(r.outDir, l.id, t + 1)),
          )
          const missing = (
            await Promise.all(
              todo.map((f) =>
                readFile(f).then(
                  () => 0,
                  () => 1,
                ),
              ),
            )
          ).reduce<number>((a, b) => a + b, 0)
          spoken.push(String(missing))
          if (run === 1) {
            // writes `after` takes, then dies
            await inner.speak({ ...r, lines: r.lines.slice(0, 1), takes: after })
            throw new CloneError('EngineFailed', 'The engine crashed.')
          }
          return inner.speak({
            ...r,
            lines: r.lines,
            onProgress: r.onProgress,
          })
        },
      }
    }

    it('retries after a crash and reuses the takes already made', async () => {
      const spoken: string[] = []
      const out = await speakCloned(
        { ...base(), takes: 2, resumable: true },
        { port: flaky(2, spoken), ffmpeg, run },
      )
      expect(out.sentences).toHaveLength(3)
      expect(spoken).toHaveLength(2)
      expect(Number(spoken[1])).toBeLessThan(Number(spoken[0]))
    })

    it('keeps finished takes after a cancel so a later call continues', async () => {
      const controller = new AbortController()
      const error = await speakCloned(
        {
          ...base(),
          resumable: true,
          signal: controller.signal,
          onProgress: (e) => e.phase === 'speaking' && e.done === 2 && controller.abort(),
        },
        { port: port(), ffmpeg, run },
      ).catch((e: unknown) => e)
      expect(error).toMatchObject({ code: 'Cancelled' })
      expect((await readdir(join(dir, 'takes'))).length).toBeGreaterThanOrEqual(2)
    })

    it('gives up after three runs without a new take', async () => {
      const dead: CloneVoicePort = {
        name: 'dead',
        status: async () => ({ installed: true, healthy: true }),
        speak: async () => {
          throw new CloneError('EngineFailed', 'It never starts.')
        },
      }
      const error = await speakCloned(
        { ...base(), resumable: true },
        { port: dead, ffmpeg, run },
      ).catch((e: unknown) => e)
      expect(error).toMatchObject({ code: 'EngineFailed' })
    })
  })
})
