import { randomUUID } from 'node:crypto'
import { copyFile, mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { JobPaused } from '../../../job-paused'
import { fakeRunCtx } from '../../studio/fakes'
import { fakeRunnerDeps } from '../fakes'
import { createLiveVoice } from '../live/voice-engine'
import { VoiceoverTimings } from '../schemas'
import { createVoiceoverRunner } from '../voiceover-runner'
import { OWN_VOICES_DIR } from '../../../../voices/own-store'
import { CloneError, takeFile } from './port'
import type { CloneVoicePort } from './port'
import { speechSeconds, synthSpeech } from './synthetic-speech'
import { encodeWav, readWav } from './wav-read'

/** End to end with a fake engine (spec 058 AC-10): the real runner, parts, takes, checks, clean-up and joins. */
const OWN_ID = randomUUID()
const lines = Array.from({ length: 40 }, (_, i) => ({
  text: `Sentence number ${String(i)} talks about the launch of the new product.`,
  ...(i % 9 === 0 ? { pause: 'long' as const } : {}),
}))

function engine() {
  const spoken: string[] = []
  const port: CloneVoicePort = {
    name: 'fake',
    status: async () => ({ installed: true, healthy: true }),
    speak: async (r) => {
      const result = []
      for (const line of r.lines) {
        const takes = []
        for (let take = 1; take <= r.takes; take += 1) {
          if (r.signal?.aborted) throw new CloneError('Cancelled', 'Speaking was cancelled.')
          const seconds = speechSeconds(line.text) + 0.35
          const file = takeFile(r.outDir, line.id, take)
          await writeFile(file, encodeWav(synthSpeech({ seconds, rate: 44100, level: 0.4 }), 44100))
          spoken.push(line.id)
          takes.push({ file, seconds, seed: r.seed + take })
          r.onProgress?.({ lineId: line.id, take, done: take, total: r.takes, seconds })
        }
        result.push({ id: line.id, takes })
      }
      return { lines: result }
    },
  }
  return { port, spoken }
}

async function setup() {
  const root = await mkdtemp(join(tmpdir(), 'mw-vo-clone-'))
  const dataDir = join(root, 'data')
  await mkdir(join(dataDir, OWN_VOICES_DIR), { recursive: true })
  await writeFile(
    join(dataDir, OWN_VOICES_DIR, `${OWN_ID}.wav`),
    encodeWav(new Float32Array(24000 * 6).fill(0.05), 24000),
  )
  const fake = engine()
  const voice = createLiveVoice({
    modulePath: async (id) => `/tools/${id}`,
    root,
    dataDir,
    port: fake.port,
    run: async (_f, args) => copyFile(args[args.indexOf('-i') + 1] ?? '', args.at(-1) ?? ''),
  })
  const runner = createVoiceoverRunner(fakeRunnerDeps([], { voice: async () => voice }))
  const make = (voiceId: string) =>
    runner.payload.parse({
      sessionId: randomUUID(),
      title: 'Cloned',
      lines,
      voice: voiceId,
      speed: 1,
    })
  const payload = make(`own-${OWN_ID}`)
  return { runner, payload, make, fake, dir: await mkdtemp(join(tmpdir(), 'mw-vo-clone-job-')) }
}

describe('voiceover in an own voice through the fake engine', () => {
  it('speaks the parts, joins them gaplessly and measures sentence times from the audio', async () => {
    const { runner, payload, fake, dir } = await setup()
    const c = fakeRunCtx(dir)
    await runner.run(payload, c.ctx)
    const files = c.outputs.added[0]?.files ?? []
    const named = (n: string) => files.find((f) => basename(f) === n) ?? ''
    const wav = readWav(await readFile(named('voiceover.wav')))
    const timings = VoiceoverTimings.parse(
      JSON.parse(await readFile(named('timings.json'), 'utf8')),
    )
    expect(timings.sentences).toHaveLength(lines.length)
    expect(wav.seconds).toBeCloseTo(timings.seconds, 1)
    const starts = timings.sentences.map((s) => s.start)
    expect(starts).toEqual([...starts].sort((a, b) => a - b))
    expect(c.steps.filter((s) => s.step?.startsWith('Part ')).length).toBeGreaterThan(1)
    expect(fake.spoken.length).toBeGreaterThan(lines.length) // several takes per line
  })

  it('pauses at a part boundary and a continue only speaks the parts that are missing', async () => {
    const { runner, payload, fake, dir } = await setup()
    const first = fakeRunCtx(dir)
    let parts = 0
    await expect(
      runner.run(payload, {
        ...first.ctx,
        report: (u) => {
          first.ctx.report(u)
          if (u.step?.startsWith('Part ')) parts += 1
        },
        pauseRequested: () => parts >= 2,
      }),
    ).rejects.toBeInstanceOf(JobPaused)
    const before = fake.spoken.length
    expect(before).toBeGreaterThan(0)
    await runner.run(payload, fakeRunCtx(dir).ctx)
    const whole = await setup()
    await whole.runner.run(whole.payload, fakeRunCtx(whole.dir).ctx)
    expect(fake.spoken.length).toBe(whole.fake.spoken.length) // nothing was spoken twice
  })

  it('cancel stops the run with a plain message and no output', async () => {
    const { runner, payload, dir } = await setup()
    const c = fakeRunCtx(dir)
    await expect(runner.run(payload, { ...c.ctx, signal: AbortSignal.abort() })).rejects.toThrow()
    expect(c.outputs.added).toHaveLength(0)
  })

  it('a deleted own voice says it is no longer available', async () => {
    const { runner, make, dir } = await setup()
    const gone = make(`own-${randomUUID()}`)
    await expect(runner.run(gone, fakeRunCtx(dir).ctx)).rejects.toThrow(/no longer available/)
  })
})
