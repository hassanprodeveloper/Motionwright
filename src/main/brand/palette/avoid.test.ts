import { describe, expect, it } from 'vitest'
import { resolveAvoid } from './avoid'
import { hueDistance } from './harmony'

describe('resolveAvoid', () => {
  it('reads hex codes and colour names, in any case', () => {
    const out = resolveAvoid(['#16A34A', 'Red', 'brown', 'beige'])
    if (!out.ok) throw new Error(out.error)
    expect(out.hexes).toHaveLength(4)
    expect(out.hexes[0]).toBe('#16a34a')
    expect(hueDistance(out.hexes[1]!, '#ff0000')).toBeLessThan(5)
  })

  it('names the colour it does not know', () => {
    const out = resolveAvoid(['blue', 'glorp'])
    expect(out).toMatchObject({ ok: false, error: expect.stringContaining('glorp') })
  })

  it('accepts nothing', () => {
    expect(resolveAvoid(undefined)).toEqual({ ok: true, hexes: [] })
  })
})
