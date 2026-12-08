import { describe, expect, it } from 'vitest'
import { DESTINATIONS, Generation, GenerationSettings, kindOf } from './generation'

describe('destinations', () => {
  it('maps every destination to a kind and groups by kind', () => {
    expect(kindOf('youtube-short')).toBe('video')
    expect(kindOf('instagram-carousel')).toBe('slider')
    expect(kindOf('linkedin-document')).toBe('pdf')
    expect(kindOf('instagram-post')).toBe('image')
    expect(new Set(DESTINATIONS.map((d) => d.id)).size).toBe(DESTINATIONS.length)
  })
})

describe('Generation', () => {
  const base = {
    id: '3f2b8c1e-5d6a-4b7c-9e8f-0a1b2c3d4e5f',
    title: 'Launch teaser',
    kind: 'video',
    destination: 'youtube-video',
    createdAt: '2026-12-09T10:00:00.000Z',
  }
  it('accepts a matching kind and destination', () => {
    expect(Generation.safeParse(base).success).toBe(true)
  })
  it('rejects a kind that does not match the destination', () => {
    expect(Generation.safeParse({ ...base, kind: 'pdf' }).success).toBe(false)
  })
})

describe('GenerationSettings', () => {
  it('requires kind and destination and defaults the rest', () => {
    const s = GenerationSettings.parse({ kind: 'video', destination: 'youtube-video' })
    expect(s.description).toBe('')
    expect(s.brandKitId).toBeNull()
  })
})

describe('GenerationSettings audio', () => {
  it('defaults captions to false and accepts the id formats', () => {
    const s = GenerationSettings.parse({ kind: 'video', destination: 'youtube-video' })
    expect(s.captions).toBe(false)
    const id = '3f2b8c1e-5d6a-4b7c-9e8f-0a1b2c3d4e5f'
    expect(
      GenerationSettings.safeParse({ ...s, voice: `rec:${id}`, music: 'generated' }).success,
    ).toBe(true)
    expect(GenerationSettings.safeParse({ ...s, voice: 'rec:bad' }).success).toBe(false)
    expect(GenerationSettings.safeParse({ ...s, music: 'rock' }).success).toBe(false)
  })
})
