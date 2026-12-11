import { describe, expect, it } from 'vitest'
import { stitch, type StitchUnit } from './unit-stitch'
import { rmsDb } from './wav-read'

const RATE = 24000
/** A tone of `seconds` with `lead` and `tail` seconds of near-silence around it. */
function tone(seconds: number, amp: number, lead = 0.2, tail = 0.3): Float32Array {
  const out = new Float32Array(Math.round((lead + seconds + tail) * RATE))
  for (let i = Math.round(lead * RATE); i < Math.round((lead + seconds) * RATE); i += 1)
    out[i] = amp * Math.sin(i / 7)
  return out
}
const unit = (samples: Float32Array, pauseAfter: number, line = 0): StitchUnit => ({
  samples,
  rate: RATE,
  pauseAfter,
  line,
})

describe('stitch', () => {
  it('trims edge silence and places the planned pause between chunks', () => {
    const r = stitch([unit(tone(1, 0.3), 0.5), unit(tone(1, 0.3), 0, 1)])
    const [a, b] = r.spans
    expect(a?.start).toBe(0)
    expect(a?.end ?? 0).toBeGreaterThan(1)
    expect(a?.end ?? 0).toBeLessThan(1.2) // lead and tail silence is gone (kept: 30 ms and 80 ms)
    expect((b?.start ?? 0) - (a?.end ?? 0)).toBeCloseTo(0.5, 2)
    expect(r.seconds).toBeCloseTo(b?.end ?? 0, 3)
    expect(r.samples.length / RATE).toBeCloseTo(r.seconds, 2)
  })

  it('starts and ends every chunk at zero, so a join cannot click', () => {
    const r = stitch([unit(tone(0.5, 0.4, 0, 0), 0.1), unit(tone(0.5, 0.4, 0, 0), 0, 1)])
    for (const s of r.spans) {
      const first = Math.round(s.start * RATE)
      const last = Math.round(s.end * RATE) - 1
      expect(Math.abs(r.samples[first] ?? 1)).toBeLessThan(0.01)
      expect(Math.abs(r.samples[last] ?? 1)).toBeLessThan(0.01)
    }
    let biggestJump = 0
    for (let i = 1; i < r.samples.length; i += 1)
      biggestJump = Math.max(biggestJump, Math.abs((r.samples[i] ?? 0) - (r.samples[i - 1] ?? 0)))
    expect(biggestJump).toBeLessThan(0.1)
  })

  it('moves chunk levels toward the median but keeps delivery differences', () => {
    const r = stitch([
      unit(tone(1, 0.05), 0.2),
      unit(tone(1, 0.2), 0.2, 1),
      unit(tone(1, 0.2), 0, 2),
    ])
    const level = (i: number) => {
      const s = r.spans[i]
      return rmsDb(
        r.samples.slice(Math.round((s?.start ?? 0) * RATE), Math.round((s?.end ?? 0) * RATE)),
      )
    }
    const before = 20 * Math.log10(0.2 / 0.05) // 12 dB apart
    expect(level(1) - level(0)).toBeLessThan(before)
    expect(level(1) - level(0)).toBeGreaterThan(before - 6.5) // at most 3 dB moved each way
  })

  it('refuses nothing to say', () => {
    expect(() => stitch([])).toThrow()
  })
})
