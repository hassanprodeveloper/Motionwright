import { describe, expect, it } from 'vitest'
import { fakeClock } from './test-kit'
import { createReportThrottle, PROGRESS_THROTTLE_MS } from './throttle'
import type { JobReport } from './throttle'

const setup = () => {
  const clock = fakeClock()
  const out: JobReport[] = []
  const t = createReportThrottle(clock, (u) => out.push(u))
  return { clock, out, t }
}

describe('AC-15 runner reports are throttled', () => {
  it('passes the first progress report, then at most one per window', () => {
    const { clock, out, t } = setup()
    t.report({ progress: 0.1 })
    t.report({ progress: 0.2 })
    t.report({ progress: 0.3 })
    expect(out).toEqual([{ progress: 0.1 }])
    clock.advance(PROGRESS_THROTTLE_MS)
    t.report({ progress: 0.4 })
    expect(out.at(-1)).toEqual({ progress: 0.4 })
    expect(out).toHaveLength(2)
  })

  it('passes a new step at once, with the latest progress', () => {
    const { out, t } = setup()
    t.report({ progress: 0.1 })
    t.report({ progress: 0.2 })
    t.report({ step: 'Voice is being generated' })
    expect(out.at(-1)).toEqual({ step: 'Voice is being generated', progress: 0.2 })
  })

  it('does not repeat an unchanged step as a new step', () => {
    const { out, t } = setup()
    t.report({ step: 'Capturing frames' })
    t.report({ step: 'Capturing frames' })
    expect(out).toHaveLength(1)
  })

  it('clamps progress to 0..1 and ignores NaN', () => {
    const { clock, out, t } = setup()
    t.report({ progress: 1.7 })
    clock.advance(PROGRESS_THROTTLE_MS)
    t.report({ progress: -2 })
    clock.advance(PROGRESS_THROTTLE_MS)
    t.report({ progress: Number.NaN })
    expect(out).toEqual([{ progress: 1 }, { progress: 0 }])
  })

  it('cuts a long step to 120 characters', () => {
    const { out, t } = setup()
    t.report({ step: 'x'.repeat(300) })
    expect(out[0]?.step).toHaveLength(120)
  })

  it('ignores every report after stop', () => {
    const { clock, out, t } = setup()
    t.stop()
    clock.advance(PROGRESS_THROTTLE_MS)
    t.report({ step: 'Late', progress: 0.9 })
    expect(out).toEqual([])
  })
})
