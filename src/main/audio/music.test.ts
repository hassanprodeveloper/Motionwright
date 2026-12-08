import { mkdtemp, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { Mood } from '@shared/audio'
import { runMusicContract } from './contract-music'
import { createFakeMusic } from './fake-music'
import { createSynthMusic } from './synth-music'
import { readWav, rmsDb } from './wav'

runMusicContract('FakeMusic', createFakeMusic)
runMusicContract('SynthMusic', createSynthMusic)

async function make(mood: Mood, seconds = 12, seed = 5) {
  const outFile = join(await mkdtemp(join(tmpdir(), 'mw-synth-')), 'm.wav')
  await createSynthMusic().generate({ seconds, mood, seed, outFile })
  return readWav(await readFile(outFile))
}

describe('SynthMusic', () => {
  it('fades in and out softly', async () => {
    const wav = await make('calm')
    const edge = wav.rate / 100
    const head = wav.samples.subarray(0, edge)
    const tail = wav.samples.subarray(wav.samples.length - edge)
    const mid = wav.samples.subarray(wav.rate * 4, wav.rate * 4 + edge)
    expect(rmsDb(head)).toBeLessThan(rmsDb(mid) - 12)
    expect(rmsDb(tail)).toBeLessThan(rmsDb(mid) - 12)
  })

  it('keeps loudness within a fixed range for every mood', async () => {
    for (const mood of ['calm', 'upbeat', 'dramatic'] as const) {
      const wav = await make(mood)
      const body = wav.samples.subarray(wav.rate * 2, wav.samples.length - wav.rate * 2)
      const db = rmsDb(body)
      expect(db).toBeGreaterThan(-26)
      expect(db).toBeLessThan(-14)
      expect(wav.samples.reduce((m, x) => Math.max(m, Math.abs(x)), 0)).toBeLessThanOrEqual(0.95)
    }
  })

  it('sounds different for each mood', async () => {
    const [a, b, c] = await Promise.all([make('calm'), make('upbeat'), make('dramatic')])
    expect(Buffer.from(a.samples.buffer).equals(Buffer.from(b.samples.buffer))).toBe(false)
    expect(Buffer.from(b.samples.buffer).equals(Buffer.from(c.samples.buffer))).toBe(false)
  })

  it('handles a very short request', async () => {
    const wav = await make('calm', 0.5)
    expect(wav.seconds).toBeCloseTo(0.5, 2)
  })
})
