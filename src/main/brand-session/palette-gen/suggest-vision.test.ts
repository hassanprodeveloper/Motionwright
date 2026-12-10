import { describe, expect, it } from 'vitest'
import { SuggestPaletteInput } from '@shared/brand-session'
import { suggestPalettes } from './suggest'
import type { PaletteSource, Proposal } from './types'

const green: Proposal = {
  name: 'Test',
  reason: 'A garden wants green.',
  primary: '#2e7d32',
  secondary: '#a5d6a7',
  accent: '#b5651d',
  tint: '#2e7d32',
  appearance: 'light',
  keep: ['primary'],
}
const source = (p: Partial<Proposal>): PaletteSource => ({
  modes: ['mood'],
  propose: () => ({ ok: true, proposals: [{ ...green, ...p }] }),
})
const run = (p: Partial<Proposal>) => {
  const out = suggestPalettes(SuggestPaletteInput.parse({ mode: 'mood' }), [source(p)])
  if (!out.ok) throw new Error(out.error)
  return out.palettes[0]!
}

describe('suggestPalettes colour-blindness gate', () => {
  it('nudges a generated accent so there is no warning and the user colour stays', () => {
    const p = run({})
    expect(p.warnings).toEqual([])
    expect(p.swatches.find((s) => s.role === 'primary')?.hex).toBe('#2e7d32')
    expect(p.swatches.find((s) => s.role === 'accent')?.hex).not.toBe('#b5651d')
  })

  it('attaches a warning when both colours are the unchangeable user colours', () => {
    const p = run({ keep: ['primary', 'accent'] })
    expect(p.swatches.find((s) => s.role === 'accent')?.hex).toBe('#b5651d')
    expect(p.warnings).toEqual(['Main and accent look alike for red-green colour blindness.'])
  })
})
