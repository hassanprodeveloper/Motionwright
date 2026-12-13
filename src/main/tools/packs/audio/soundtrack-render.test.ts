import { mkdtemp } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { fakeCtx, fakeRunCtx } from '../studio/fakes'
import { renderScore } from './soundtrack-render'
import { createSoundtrackRunner, SOUNDTRACK_STEP } from './soundtrack-runner'
import { Score, SoundtrackPayload } from './soundtrack-score'
import { demoScore } from './soundtrack-fixture'
import { soundtrack } from './soundtrack'

const score = Score.parse(demoScore)

describe('soundtrack renderer', () => {
  it('is deterministic, stereo, 44.1 kHz long enough, audible and under the ceiling', async () => {
    const a = await renderScore(score)
    const b = await renderScore(score)
    expect(a.left.length).toBe(8 * 44100)
    expect(Buffer.from(a.left.buffer).equals(Buffer.from(b.left.buffer))).toBe(true)
    expect(Buffer.from(a.right.buffer).equals(Buffer.from(b.right.buffer))).toBe(true)
    let peak = 0
    for (const v of a.left) peak = Math.max(peak, Math.abs(v))
    expect(peak).toBeGreaterThan(0.1)
    expect(peak).toBeLessThanOrEqual(0.95)
    expect(Buffer.from(a.left.buffer).equals(Buffer.from(a.right.buffer))).toBe(false)
  })
  it('changes with the seed and stops when cancelled', async () => {
    const other = await renderScore({ ...score, seed: 99 })
    const base = await renderScore(score)
    expect(Buffer.from(other.left.buffer).equals(Buffer.from(base.left.buffer))).toBe(false)
    await expect(renderScore(score, { signal: AbortSignal.abort() })).rejects.toThrow()
  })
})

describe('audio_soundtrack tool and runner', () => {
  it('queues audio.soundtrack on the audio lane with the score', async () => {
    const ctx = await fakeCtx()
    const out = await soundtrack.run(soundtrack.input.parse({ score: demoScore }), ctx)
    expect(out.status).toBe('queued')
    expect(ctx.queued[0]).toMatchObject({ lane: 'audio', kind: 'audio.soundtrack', waitedOn: true })
    expect(SoundtrackPayload.safeParse(ctx.queued[0]?.payload).success).toBe(true)
  })
  it('saves soundtrack.wav then beats.json and reports progress (fake renderer)', async () => {
    const calls: string[] = []
    const runner = createSoundtrackRunner(async (s, o) => {
      calls.push(`render:${s.bpm}`)
      o.onProgress?.(0.5, 'half')
      return { left: new Float32Array(100), right: new Float32Array(100), seconds: 8 }
    })
    const dir = await mkdtemp(join(tmpdir(), 'mw-soundtrack-'))
    const { ctx, steps, outputs } = fakeRunCtx(dir, { kind: 'audio.soundtrack' })
    const payload = runner.payload.parse({
      sessionId: randomUUID(),
      title: 'Beat',
      score: demoScore,
    })
    const result = await runner.run(payload, ctx)
    expect(calls).toEqual(['render:120'])
    expect(steps.some((s) => s.step === SOUNDTRACK_STEP)).toBe(true)
    expect(steps.some((s) => s.step === 'half')).toBe(true)
    expect(outputs.added[0]?.files.map((f) => f.split('/').pop())).toEqual([
      'soundtrack.wav',
      'beats.json',
    ])
    expect(result.handles).toHaveLength(1)
  })
})
