import { describe, expect, it } from 'vitest'
import { BrandKit } from '@shared/brand-kit'
import { kit } from './fixtures'
import { editInChatPrompt, kitCardView, kitDetailView } from './brand-kit-view'

const summary = {
  id: kit.id,
  status: 'saved' as const,
  name: 'Acme',
  version: 3,
  updatedAt: kit.updatedAt,
  swatch: ['#c2410c', '#0b0b0f', '#fafafa'],
}

describe('AC-40 brand kit view models', () => {
  it('card: name, version and update date, swatch labelled by hex', () => {
    expect(kitCardView(summary, 'en-GB')).toEqual({
      id: kit.id,
      name: 'Acme',
      meta: 'Version 3 · updated 11 Dec 2026',
      swatch: [
        { hex: '#c2410c', label: '#c2410c' },
        { hex: '#0b0b0f', label: '#0b0b0f' },
        { hex: '#fafafa', label: '#fafafa' },
      ],
      draft: false,
      sessionId: null,
    })
  })
  it('card of a draft says Draft and names the chat that makes it (spec 057 AC-9)', () => {
    const chat = '11111111-1111-4111-8111-111111111111'
    const v = kitCardView({ ...summary, status: 'draft', sessionId: chat }, 'en-GB')
    expect(v).toMatchObject({ draft: true, sessionId: chat, meta: 'Draft · updated 11 Dec 2026' })
  })
  it('detail: palette with role and brand names, fonts line, tone, voice, rules', () => {
    const v = kitDetailView(kit, 'en-GB')
    expect(v.palette[0]).toEqual({ role: 'primary', hex: '#c2410c', label: 'Primary · Ember' })
    expect(v.palette[1]!.label).toBe('Background')
    expect(v.fonts).toBe('Heading: Poppins 700 · Body: Inter 400, 700')
    expect(v).toMatchObject({
      tone: 'warm, direct',
      voice: 'Preset voice af_heart at 1.1x',
      hasLogo: false,
      dos: ['Sentence case headlines'],
      donts: ['No emoji icons'],
    })
    expect(
      kitDetailView(BrandKit.parse({ ...kit, tone: '', voice: undefined }), 'en-GB'),
    ).toMatchObject({ tone: null, voice: null })
  })
  it('edit in chat asks the agent to update this kit by id', () => {
    const p = editInChatPrompt(kit)
    expect(p).toContain('Acme')
    expect(p).toContain(kit.id)
    expect(p).toMatch(/brand_update/)
  })
})

describe('kit detail screen view', () => {
  it('splits the tone into tags and shows each font with its weights', () => {
    const v = kitDetailView({ ...kit, tone: 'premium, editorial; proof over hype' })
    expect(v.toneTags).toEqual(['premium', 'editorial', 'proof over hype'])
    expect(v.headingFont).toEqual({
      family: kit.fonts.heading.family,
      weights: kit.fonts.heading.weights.join(' · '),
    })
    expect(kitDetailView({ ...kit, tone: ' ' }).toneTags).toEqual([])
  })
})
