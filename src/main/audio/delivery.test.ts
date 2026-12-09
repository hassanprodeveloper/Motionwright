import { describe, expect, it } from 'vitest'
import { planDelivery } from './delivery'

const LONG =
  'Teams that switch to Aurora tell us they spend less time in meetings, and they ship faster than ever before.'

describe('planDelivery', () => {
  it('turns a plain script into lines with inferred delivery', () => {
    const plan = planDelivery({ script: 'Meet Aurora. Why wait? Start today!' })
    expect(plan.lines.map((l) => l.text)).toEqual(['Meet Aurora.', 'Why wait?', 'Start today!'])
    expect(plan.lines[1]?.delivery).toBe('warm')
    expect(plan.lines[2]?.delivery).toBe('upbeat')
  })

  it('splits a long sentence at clauses and ends each unit with its line index', () => {
    const plan = planDelivery({ lines: [{ text: LONG }] })
    expect(plan.units.length).toBeGreaterThan(1)
    expect(plan.units.every((u) => u.line === 0)).toBe(true)
    expect(plan.units.map((u) => u.text).join(' ')).toBe(LONG)
  })

  it('varies speed: short lines slower than long ones, and calm slower than upbeat', () => {
    const speeds = (script: string) => planDelivery({ script }).units.map((u) => u.speed)
    const short = speeds('Just this.')[0] ?? 0
    const long = planDelivery({ lines: [{ text: LONG }] }).units[0]?.speed ?? 0
    expect(short).toBeLessThan(long)
    const calm = planDelivery({ lines: [{ text: 'Take a breath now.', delivery: 'calm' }] })
    const upbeat = planDelivery({ lines: [{ text: 'Take a breath now.', delivery: 'upbeat' }] })
    expect(calm.units[0]?.speed ?? 9).toBeLessThan(upbeat.units[0]?.speed ?? 0)
  })

  it('uses different pauses per cue and none after the last line', () => {
    const plan = planDelivery({
      lines: [
        { text: 'One.', pause: 'none' },
        { text: 'Two.', pause: 'beat' },
        { text: 'Three.', pause: 'long' },
        { text: 'Four.', pause: 'short' },
      ],
    })
    const pauses = plan.units.map((u) => u.pauseAfter)
    expect(new Set(pauses).size).toBe(4)
    expect(pauses[3]).toBe(0)
    expect(pauses[2] ?? 0).toBeGreaterThan(pauses[1] ?? 9)
  })

  it('treats a blank line in a script as a long pause', () => {
    const plan = planDelivery({ script: 'First idea.\n\nSecond idea. Third.' })
    expect(plan.lines[0]?.pause).toBe('long')
  })

  it('multiplies by the requested base speed and stays in range', () => {
    const slow = planDelivery({ script: 'Hello there friend.' }, 0.5)
    const fast = planDelivery({ script: 'Hello there friend.' }, 2)
    expect(slow.units[0]?.speed).toBeGreaterThanOrEqual(0.5)
    expect(fast.units[0]?.speed).toBeLessThanOrEqual(2)
  })

  it('breaks a long written sentence into shorter spoken ones', () => {
    const plan = planDelivery({ script: LONG })
    expect(plan.lines.map((l) => l.text)).toEqual([
      'Teams that switch to Aurora tell us they spend less time in meetings.',
      'And they ship faster than ever before.',
    ])
  })

  it('starts every line with a capital, as recovered caption text may not', () => {
    const plan = planDelivery({ script: 'just describe your idea. then watch it.' })
    expect(plan.lines.map((l) => l.text)).toEqual(['Just describe your idea.', 'Then watch it.'])
  })

  it('rejects input with nothing to say', () => {
    expect(() => planDelivery({ script: '  ' })).toThrow()
  })
})
