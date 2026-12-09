import { describe, expect, it } from 'vitest'
import type { BrandKit } from '@shared/brand'
import { brandSessionContext } from './context'
import type { ContextInput } from './context'

const base: ContextInput = {
  draft: { colors: {}, fonts: {}, sources: {} },
  swatches: [],
  site: null,
  kit: null,
  hasLogo: false,
  researchOn: true,
  decisions: [],
  knownStyles: ['clean-corporate', 'bold-kinetic'],
}

const kit: BrandKit = {
  id: '5b0f6d3e-8c1a-4f0e-9a52-2d8a7c1e4b90',
  name: 'Old Kit',
  colors: {
    primary: '#112233',
    secondary: '#223344',
    accent: '#ff5500',
    background: '#ffffff',
    text: '#000000',
  },
  fonts: { heading: { family: 'Inter' }, body: { family: 'Georgia' } },
  logo: null,
  style: null,
  voice: null,
  tone: 'calm',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

describe('brandSessionContext', () => {
  it('says what is missing for a new kit', () => {
    const t = brandSessionContext(base)
    expect(t).toMatch(/new brand kit/i)
    expect(t).toMatch(/Logo: none attached/)
    expect(t).toMatch(/Web research: on/)
    expect(t).toMatch(/Styles: clean-corporate, bold-kinetic/)
  })
  it('lists the draft with sources and the allowed colours', () => {
    const t = brandSessionContext({
      ...base,
      draft: {
        name: 'Acme',
        colors: { primary: '#f2532c' },
        fonts: { heading: 'Geist' },
        sources: { name: 'user', 'colors.primary': 'logo', 'fonts.heading': 'site' },
      },
      swatches: [{ hex: '#f2532c', share: 0.7, role: 'vivid' }],
      hasLogo: true,
    })
    expect(t).toContain('name: Acme (from user)')
    expect(t).toContain('primary: #f2532c (from logo)')
    expect(t).toContain('heading: Geist (found on site)')
    expect(t).toContain('#f2532c 70% vivid')
    expect(t).toMatch(/Logo: attached/)
  })
  it('starts an improve session from the kit being improved', () => {
    const t = brandSessionContext({ ...base, kit })
    expect(t).toMatch(/improving the kit "Old Kit"/i)
    expect(t).toContain('primary #112233')
    expect(t).toContain('Georgia')
  })
  it('stays under 6000 characters however much it is given', () => {
    const t = brandSessionContext({
      ...base,
      decisions: Array.from({ length: 400 }, (_, i) => `decision ${i} `.repeat(5)),
    })
    expect(t.length).toBeLessThanOrEqual(6000)
  })
})
