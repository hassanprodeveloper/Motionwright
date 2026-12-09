const KEEP_BELOW = 0.93 // a new narration within 7 % shorter than the old one is kept as is
const FLOOR = 0.9
const CEILING = 1.25

/**
 * Pace multiplier that makes a re-spoken narration about as long as the old one, so the scenes timed to the old
 * narration still line up. `produced` is the length at pace 1, `target` the length to match.
 */
export function fitSpeed(produced: number, target: number): number {
  const ratio = produced / target
  if (ratio > 1) return Math.min(CEILING, Math.round(ratio * 1000) / 1000)
  if (ratio >= KEEP_BELOW) return 1
  return Math.max(FLOOR, Math.round(ratio * 1000) / 1000)
}
