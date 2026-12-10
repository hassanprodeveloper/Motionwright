import type { ScriptLine } from '@shared/audio'
import type { NarrationProgress } from './clone-report'
import { planDelivery } from './delivery'
import type { SpeakProgress } from './voice-eta'

const words = (t: string): number => t.split(/\s+/).filter(Boolean).length

/**
 * Turns the narration's per-take events into what a voice job shows (spec 047): lines done, words still to speak and
 * how long the take that just finished took, measured on the wall clock. Takes found on disk are counted as done but
 * never measured, so a resumed run does not make the estimate look fast.
 */
export function speakProgress(
  lines: ScriptLine[],
  emit: (p: SpeakProgress) => void,
  now: () => number = Date.now,
): (e: NarrationProgress) => void {
  const plan = planDelivery({ lines })
  let last = now()
  return (e) => {
    if (e.phase !== 'speaking') return
    const current = e.unit - 1
    const takes = e.takes ?? 1
    const unitDone = (e.take ?? takes) >= takes
    const finished = unitDone ? e.unit : current // pieces fully spoken
    const linesDone = plan.lines.filter((_, l) =>
      plan.units.every((u, i) => u.line !== l || i < finished),
    ).length
    const own = words(plan.units[current]?.text ?? '')
    const remainingWords =
      plan.units.reduce((n, u, i) => n + (i > current ? words(u.text) * takes : 0), 0) +
      own * (takes - (e.take ?? takes))
    const at = now()
    const wall = (at - last) / 1000
    last = at
    emit({
      linesDone,
      linesTotal: plan.lines.length,
      remainingWords,
      ...(e.seconds !== undefined && !e.reused && wall > 0
        ? { measure: { audioSeconds: e.seconds, wallSeconds: wall, words: own } }
        : {}),
    })
  }
}
