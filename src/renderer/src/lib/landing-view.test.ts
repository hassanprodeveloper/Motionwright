import { describe, expect, it } from 'vitest'
import { DESTINATIONS } from '@shared/generation'
import { destinationCards, kindToggles, startPlan } from './landing-view'

describe('kindToggles', () => {
  it('offers Video, Image, Carousel and PDF in that order', () => {
    expect(kindToggles().map((k) => [k.kind, k.label])).toEqual([
      ['video', 'Video'],
      ['image', 'Image'],
      ['slider', 'Carousel'],
      ['pdf', 'PDF'],
    ])
  })
})

describe('destinationCards', () => {
  it('lists every destination of the kind with a size line', () => {
    const cards = destinationCards('video')
    const expected = DESTINATIONS.filter((d) => d.kind === 'video')
    expect(cards.map((c) => c.id)).toEqual(expected.map((d) => d.id))
    for (const c of cards) expect(c.detail).toMatch(/^\d+x\d+/)
  })
})

describe('startPlan', () => {
  it('needs a destination: it is chosen up front and cannot change later', () => {
    expect(startPlan(null, 'make a teaser')).toBeNull()
  })
  it('allows starting without a first message', () => {
    expect(startPlan('youtube-video', '   ')).toEqual({
      destination: 'youtube-video',
      message: undefined,
    })
  })
  it('trims the first message', () => {
    expect(startPlan('youtube-video', '  make a teaser \n')).toEqual({
      destination: 'youtube-video',
      message: 'make a teaser',
    })
  })
})
