import { describe, expect, it } from 'vitest'
import { MIN_CONTRAST, MOODS, SuggestPaletteInput } from '@shared/brand-session'
import { contrastRatio } from '../contrast'
import { hueDistance } from './harmony'
import { suggestPalettes } from './suggest'

const req = (over: Record<string, unknown>) => SuggestPaletteInput.parse({ mode: 'mood', ...over })
const hex = (p: { swatches: { role: string; hex: string }[] }, r: string) =>
  p.swatches.find((s) => s.role === r)?.hex ?? ''
const run = (over: Record<string, unknown>) => {
  const out = suggestPalettes(req(over))
  if (!out.ok) throw new Error(out.error)
  return out.palettes
}

describe('mood mode', () => {
  it('knows the seven mood words', () => {
    expect([...MOODS]).toEqual(['playful', 'calm', 'bold', 'premium', 'warm', 'cool', 'energetic'])
  })
  it('is reproducible: the same inputs give the same colours', () => {
    expect(run({ mood: 'playful' })).toEqual(run({ mood: 'playful' }))
  })
  it('every mood gives readable palettes in both appearances', () => {
    for (const mood of MOODS)
      for (const appearance of ['light', 'dark'] as const) {
        const out = run({ mood, appearance })
        expect(out.length).toBeGreaterThan(0)
        for (const p of out)
          expect(contrastRatio(hex(p, 'text'), hex(p, 'background'))).toBeGreaterThanOrEqual(
            MIN_CONTRAST,
          )
      }
  })
  it('different moods give different colours', () => {
    expect(hex(run({ mood: 'calm' })[0]!, 'primary')).not.toBe(
      hex(run({ mood: 'energetic' })[0]!, 'primary'),
    )
  })
  it('warm stays near orange and cool near blue', () => {
    expect(hueDistance(hex(run({ mood: 'warm' })[0]!, 'primary'), '#ff8800')).toBeLessThan(60)
    expect(hueDistance(hex(run({ mood: 'cool' })[0]!, 'primary'), '#0088ff')).toBeLessThan(60)
  })
  it('keeps a seed colour exactly as the main colour', () => {
    expect(hex(run({ mood: 'bold', seed: ['#2563eb'] })[0]!, 'primary')).toBe('#2563eb')
  })
  it('needs a mood word', () => {
    const out = suggestPalettes(req({}))
    expect(out.ok).toBe(false)
    if (!out.ok) expect(out.error).toMatch(/playful/)
  })
  it('gives each palette a name and a reason, the first recommended', () => {
    const out = run({ mood: 'premium' })
    expect(out[0]?.recommended).toBe(true)
    for (const p of out) expect(p.reason).toMatch(/premium/i)
  })
})
