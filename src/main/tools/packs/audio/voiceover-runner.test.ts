import { randomUUID } from 'node:crypto'
import { mkdtemp, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { fakeRunCtx } from '../studio/fakes'
import { TONE_RATE, fakeRunnerDeps } from './fakes'
import { fakeSidecar } from './fake-sidecar'
import type { FakeSidecar } from './fake-sidecar'
import { planDelivery } from './live/delivery'
import { createVoiceoverRunner } from './voiceover-runner'
import { VoiceoverTimings } from './schemas'
import { parseWav } from './stitch'

const lines = Array.from({ length: 190 }, (_, i) => ({
  text: `Sentence number ${String(i)} says something about the launch of the product.`,
  ...(i % 7 === 0 ? { pause: 'long' as const } : {}),
}))
const payload = () => ({
  sessionId: randomUUID(),
  title: 'Long',
  lines,
  voice: 'af_heart',
  speed: 1,
})

const run = async (sc: FakeSidecar, dir: string, signal?: AbortSignal, withWhisper = false) => {
  const runner = createVoiceoverRunner(
    fakeRunnerDeps([], {
      voice: async () => sc.voice,
      transcriber: async () => (withWhisper ? sc.transcriber : undefined),
    }),
  )
  const c = fakeRunCtx(dir)
  const ctx = signal ? { ...c.ctx, signal } : c.ctx
  const result = await runner.run(runner.payload.parse(payload()), ctx)
  const files = c.outputs.added[0]?.files ?? []
  const file = (n: string) => files.find((f) => basename(f) === n) ?? ''
  return {
    result,
    steps: c.steps,
    wav: parseWav(await readFile(file('voiceover.wav'))),
    timings: VoiceoverTimings.parse(JSON.parse(await readFile(file('timings.json'), 'utf8'))),
  }
}
const tmp = () => mkdtemp(join(tmpdir(), 'mw-vo-'))

describe('chunked voiceover (spec 054)', () => {
  it('AC-4: a 10-minute script in chunks: the file is as long, with the same sentence times, as one call for the whole script', async () => {
    const sc = fakeSidecar()
    const plan = planDelivery({ lines }, 1)
    const whole = await sc.voice.speak({
      text: '',
      lines: plan.lines,
      voiceId: 'af_heart',
      speed: 1,
      outFile: join(await tmp(), 'whole.wav'),
    })
    const calls = sc.calls.length
    const r = await run(sc, await tmp())
    const parts = sc.calls.length - calls
    expect(parts).toBeGreaterThan(3)
    expect(r.wav.pcm.length / 2 / TONE_RATE).toBeCloseTo(whole.seconds, 2)
    expect(Math.abs(r.timings.seconds - whole.seconds)).toBeLessThanOrEqual(parts / TONE_RATE)
    expect(r.timings.sentences).toHaveLength(whole.sentences.length)
    r.timings.sentences.forEach((s, i) => {
      expect(Math.abs(s.start - (whole.sentences[i]?.start ?? 0))).toBeLessThan(0.02)
      expect(Math.abs(s.end - (whole.sentences[i]?.end ?? 0))).toBeLessThan(0.02)
    })
  })

  it('AC-2: reports Part n of N with progress n/N', async () => {
    const r = await run(fakeSidecar(), await tmp())
    const stepped = r.steps.filter((s) => s.step?.startsWith('Part '))
    expect(stepped[0]?.step).toMatch(/^Part 1 of \d+$/)
    expect(r.steps.at(-1)?.progress).toBe(1)
  })

  it('AC-5: with the transcriber, words are offset per chunk and precision stays word', async () => {
    const r = await run(fakeSidecar(), await tmp(), undefined, true)
    expect(r.timings.precision).toBe('word')
    const starts = r.timings.words.map((w) => w.start)
    expect(starts).toEqual([...starts].sort((a, b) => a - b))
    expect(starts.at(-1)).toBeGreaterThan(r.timings.seconds / 2)
  })

  it('AC-3: a retry after a break skips finished parts and gives the identical result', async () => {
    const dir = await tmp()
    const clean = await run(fakeSidecar(), await tmp())
    const broken = fakeSidecar({ failOn: (n) => (n === 5 ? 'timeout' : undefined) })
    await expect(run(broken, dir)).rejects.toThrow(/Part 5 of \d+ took too long/)
    const retry = fakeSidecar()
    const again = await run(retry, dir)
    expect(retry.calls.length).toBeLessThan(
      clean.steps.filter((s) => s.step?.startsWith('Part')).length,
    )
    expect(again.timings).toEqual(clean.timings)
    expect(again.wav.pcm.equals(clean.wav.pcm)).toBe(true)
  })

  it('AC-3: a checkpoint made for other text, voice or speed is not reused', async () => {
    const dir = await tmp()
    await run(fakeSidecar(), dir)
    const other = fakeSidecar()
    const runner = createVoiceoverRunner(fakeRunnerDeps([], { voice: async () => other.voice }))
    const c = fakeRunCtx(dir)
    await runner.run(runner.payload.parse({ ...payload(), speed: 1.2 }), c.ctx)
    expect(other.calls.length).toBeGreaterThan(3)
  })

  it('058 AC-7: the checkpoint hash includes the voice reference and engine version (its fingerprint)', async () => {
    const dir = await tmp()
    const first = fakeSidecar()
    const withKey = (key: string, sc: FakeSidecar) =>
      createVoiceoverRunner(
        fakeRunnerDeps([], { voice: async () => ({ ...sc.voice, fingerprint: async () => key }) }),
      )
    const go = (runner: ReturnType<typeof withKey>) =>
      runner.run(runner.payload.parse(payload()), fakeRunCtx(dir).ctx)
    await go(withKey('ref-v1', first))
    const same = fakeSidecar()
    await go(withKey('ref-v1', same))
    expect(same.calls).toEqual([]) // everything came from the checkpoints
    const changed = fakeSidecar()
    await go(withKey('ref-v2', changed))
    expect(changed.calls.length).toBeGreaterThan(3) // a new reference or engine speaks every part again
  })

  it('058 AC-8: a voice that reports its takes puts the time left in the job step', async () => {
    const sc = fakeSidecar()
    const slow = {
      speak: async (r: Parameters<typeof sc.voice.speak>[0]) => {
        const words = r.text.split(/\s+/).length
        for (const wall of [1, 2, 3])
          r.onSpeak?.({
            linesDone: 1,
            linesTotal: 2,
            remainingWords: words,
            measure: { audioSeconds: 1, wallSeconds: wall * 5, words: 3 },
          })
        return sc.voice.speak(r)
      },
    }
    const r = await run({ ...sc, voice: slow }, await tmp())
    expect(r.steps.some((x) => /^Part 1 of \d+, about .+ left/.test(x.step ?? ''))).toBe(true)
    expect(r.steps.some((x) => /computer is slow/.test(x.step ?? ''))).toBe(true)
  })

  it('AC-6: a cancelled job stops before the next part', async () => {
    const sc = fakeSidecar()
    await expect(run(sc, await tmp(), AbortSignal.abort())).rejects.toThrow()
    expect(sc.calls).toEqual([])
  })

  it('AC-7: the runner is resumable', () => {
    expect(createVoiceoverRunner(fakeRunnerDeps()).resumable).toBe(true)
  })
})
