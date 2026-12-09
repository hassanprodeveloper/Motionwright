import { describe, expect, it } from 'vitest'
import type { BrandKit } from '@shared/brand'
import { buildContext } from '../generations/context'
import { brandBlock } from './context'
import { input } from './test-kit'

const kit: BrandKit = {
  ...input('Acme'),
  id: crypto.randomUUID(),
  fonts: { heading: { family: 'Inter', asset: 'heading.woff2' }, body: { family: 'Georgia' } },
  logo: { file: 'logo.svg', width: 300, height: 90 },
  style: 'clean-motion',
  voice: { id: 'af_heart', speed: 1.1 },
  createdAt: 'a',
  updatedAt: 'b',
}

describe('brandBlock', () => {
  it('lists name, five colours, fonts with their files, logo path and size, tone, voice and style', () => {
    const text = brandBlock(kit)
    expect(text).toContain('Brand kit: Acme')
    for (const hex of ['#112233', '#445566', '#ff5500', '#ffffff', '#000000'])
      expect(text).toContain(hex)
    expect(text).toContain('heading "Inter" (file brand/fonts/heading.woff2)')
    expect(text).toContain('body "Georgia" (system font)')
    expect(text).toContain('brand/logo.svg, 300x90')
    expect(text).toContain('Tone: Friendly')
    expect(text).toContain('Voice: af_heart')
    expect(text).toContain('Style: clean-motion')
  })
  it('says there is no logo when there is none', () => {
    expect(brandBlock({ ...kit, logo: null })).toContain('Logo: none')
  })
})

describe('buildContext with a brand kit', () => {
  const base = {
    generation: { title: 'T', kind: 'video', destination: 'youtube-short' },
    settings: {
      kind: 'video',
      destination: 'youtube-short',
      description: '',
      style: null,
      voice: null,
      music: null,
      captions: false,
      brandKitId: kit.id,
      research: true,
    },
    brief: '',
    decisions: [],
    feedback: ['Too fast'],
  } as const
  it('adds the block only when a kit is given', () => {
    expect(buildContext(base)).not.toContain('Brand kit')
    expect(buildContext({ ...base, brand: brandBlock(kit) })).toContain('Brand kit: Acme')
  })
  it('stays inside the cap and the newest feedback still wins space', () => {
    const feedback = Array.from({ length: 400 }, (_, i) => `Correction number ${i} with detail`)
    const text = buildContext({ ...base, feedback, brand: brandBlock(kit) })
    expect(text.length).toBeLessThanOrEqual(6000)
    expect(text).toContain('Brand kit: Acme')
    expect(text).toContain('Correction number 399')
    expect(text).not.toContain('Correction number 0 ')
  })
})
