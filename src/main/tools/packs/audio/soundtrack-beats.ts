import type { Score } from './soundtrack-score'

/** `beats.json`: every beat time in seconds, for beat-synced cuts (recipe `audio-code-soundtrack`). */
export type BeatGrid = {
  bpm: number
  beatsPerBar: number
  seconds: number
  beats: number[]
  downbeats: number[]
}

const ms = (n: number): number => Math.round(n * 1000) / 1000

export function beatGrid(score: Pick<Score, 'bpm' | 'beatsPerBar' | 'bars'>): BeatGrid {
  const total = score.bars * score.beatsPerBar
  const beats: number[] = []
  const downbeats: number[] = []
  for (let i = 0; i < total; i += 1) {
    const t = ms((i * 60) / score.bpm)
    beats.push(t)
    if (i % score.beatsPerBar === 0) downbeats.push(t)
  }
  return {
    bpm: score.bpm,
    beatsPerBar: score.beatsPerBar,
    seconds: ms((total * 60) / score.bpm),
    beats,
    downbeats,
  }
}

export type BeatSyncReport = {
  ok: boolean
  /** Cuts further than `tolerance` seconds from every beat, with the beat they should move to. */
  misaligned: { cut: number; nearest: number; offset: number }[]
}

/** Optional check for the video verify step: are the cuts on the beat? Offset is `nearest - cut` (seconds). */
export function checkBeatSync(
  beats: readonly number[],
  cuts: readonly number[],
  tolerance = 0.06,
): BeatSyncReport {
  const misaligned: BeatSyncReport['misaligned'] = []
  for (const cut of cuts) {
    let nearest = Number.NaN
    let best = Number.POSITIVE_INFINITY
    for (const b of beats) {
      const d = Math.abs(b - cut)
      if (d < best) {
        best = d
        nearest = b
      }
    }
    if (best > tolerance + 1e-9) misaligned.push({ cut, nearest, offset: ms(nearest - cut) })
  }
  return { ok: misaligned.length === 0, misaligned }
}
