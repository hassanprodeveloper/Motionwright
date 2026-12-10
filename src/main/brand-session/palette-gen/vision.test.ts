import { describe, expect, it } from 'vitest'
import { contrastRatio } from '../contrast'
import { ACCENT_MIN } from './contrast-fit'
import { gateVision, MIN_DISTINCT } from './vision'

const base = { primary: '#1f4e9c', secondary: '#8aa9d6', background: '#fbfbfb', text: '#222a38' }

describe('gateVision', () => {
  it('leaves a palette alone when the colours stay apart for every kind of colour blindness', () => {
    const colors = { ...base, accent: '#e0a000' }
    const out = gateVision(colors, [])
    expect(out.colors).toEqual(colors)
    expect(out.warnings).toEqual([])
  })

  it('nudges a generated accent that turns into the main colour for red-green colour blindness', () => {
    const colors = { ...base, primary: '#2e7d32', accent: '#b5651d' }
    const out = gateVision(colors, ['primary'])
    expect(out.warnings).toEqual([])
    expect(out.colors.primary).toBe('#2e7d32')
    expect(out.colors.accent).not.toBe('#b5651d')
    expect(contrastRatio(out.colors.accent, out.colors.background)).toBeGreaterThanOrEqual(
      ACCENT_MIN,
    )
  })

  it('never changes a colour the user gave: it warns instead', () => {
    const colors = { ...base, primary: '#2e7d32', accent: '#b5651d' }
    const out = gateVision(colors, ['primary', 'accent'])
    expect(out.colors).toEqual(colors)
    expect(out.warnings).toEqual(['Main and accent look alike for red-green colour blindness.'])
  })

  it('does not blame colour blindness for colours that already look alike to everyone', () => {
    const colors = { ...base, secondary: '#2a559f', accent: '#e0a000' }
    expect(gateVision(colors, ['primary', 'secondary']).warnings).toEqual([])
  })

  it('is deterministic and keeps the threshold explained', () => {
    const colors = { ...base, primary: '#2e7d32', accent: '#b5651d' }
    expect(gateVision(colors, ['primary'])).toEqual(gateVision(colors, ['primary']))
    expect(MIN_DISTINCT).toBeGreaterThan(5)
  })
})
