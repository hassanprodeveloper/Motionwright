/** Numbers read from a clip's samples alone, no model: the input of the take checks. */

export type Metrics = {
  /** Whole clip. */
  seconds: number
  /** First to last voiced frame. */
  speech: number
  peak: number
  /** Samples at full scale. */
  clipped: number
  /** Longest quiet stretch between the first and last voiced frame. */
  gap: number
  /** Level variation of voiced frames: near 0 for a drone. */
  variation: number
  /** The clip ends while still loud, so the sentence was cut off. */
  abrupt: boolean
}

const FRAME = 0.02

/** Level of every 20 ms frame. */
function frames(samples: Float32Array, rate: number): number[] {
  const size = Math.max(1, Math.round(rate * FRAME))
  const out: number[] = []
  for (let i = 0; i + size <= samples.length; i += size) {
    let sum = 0
    for (let j = i; j < i + size; j += 1) sum += (samples[j] ?? 0) ** 2
    out.push(Math.sqrt(sum / size))
  }
  return out
}

export function measure(samples: Float32Array, rate: number): Metrics {
  const level = frames(samples, rate)
  let peak = 0
  let clipped = 0
  for (const s of samples) {
    const a = Math.abs(s)
    if (a > peak) peak = a
    if (a >= 0.995) clipped += 1
  }
  const loud = [...level].sort((a, b) => a - b)[Math.floor(level.length * 0.95)] ?? 0
  const floor = Math.max(0.003, 0.03 * loud)
  const first = level.findIndex((l) => l > floor)
  const last = level.findLastIndex((l) => l > floor)
  const base = { seconds: samples.length / rate, peak, clipped }
  if (first < 0) return { ...base, speech: 0, gap: 0, variation: 0, abrupt: false }
  let gap = 0
  let run = 0
  const voiced: number[] = []
  for (let i = first; i <= last; i += 1) {
    const l = level[i] ?? 0
    if (l > floor) {
      voiced.push(l)
      run = 0
    } else {
      run += 1
      gap = Math.max(gap, run)
    }
  }
  const mean = voiced.reduce((a, b) => a + b, 0) / voiced.length
  const spread = Math.sqrt(voiced.reduce((a, b) => a + (b - mean) ** 2, 0) / voiced.length)
  return {
    ...base,
    speech: (last - first + 1) * FRAME,
    gap: gap * FRAME,
    variation: spread / mean,
    abrupt: (level.at(-1) ?? 0) > 0.3 * loud,
  }
}
