import type { Chunk } from './chunks'
import { DEFAULT_TAKES } from './clone/narrate'
import { describeDuration, estimate } from './clone/eta'
import type { Measure, SpeakProgress } from './clone/eta'

const words = (c: Chunk): number =>
  c.pieces.reduce((n, p) => n + p.text.split(/\s+/).filter(Boolean).length, 0)

/**
 * The job step while a part is spoken (spec 058 AC-8): `Part 2 of 5, about 4 min left`, the time from the speed
 * measured so far (nothing is guessed before two takes), and on a slow computer a plain line that it takes a while.
 * `reporter(i)` is the `onSpeak` of part `i`; the estimate carries across parts.
 */
export function partReporter(
  report: (update: { step?: string; progress?: number }) => void,
  chunks: readonly Chunk[],
): (index: number) => (p: SpeakProgress) => void {
  const measures: Measure[] = []
  return (index) => (p) => {
    if (p.measure) measures.push(p.measure)
    const later = chunks.slice(index + 1).reduce((n, c) => n + words(c) * DEFAULT_TAKES, 0)
    const est = estimate(measures, p.remainingWords + later)
    const part = `Part ${String(index + 1)} of ${String(chunks.length)}`
    const left =
      est.etaSeconds === undefined ? '' : `, about ${describeDuration(est.etaSeconds)} left`
    const slow = est.slow ? '. This computer is slow, so voices take a while' : ''
    report({
      step: `${part}${left}${slow}`,
      progress: (index + p.linesDone / Math.max(1, p.linesTotal)) / chunks.length,
    })
  }
}
