import { describe, expect, it } from 'vitest'
import { CompositionLib, Recipe } from '@shared/motion-recipes'
import { DATA_RECIPES } from './index'

const NEEDED = [
  'data-chart-animation',
  'data-animated-infographic',
  'data-diagram-reveal',
  'data-whiteboard',
  'data-isometric',
  'data-map-route',
  'type-kinetic',
  'logo-animation',
  'canvas-javascript-animation',
  'canvas-motion-background',
  'three-scene',
  'three-shader',
  'three-particles',
  'three-website-flyover',
  'web-ascii-animation',
  'lottie-playback',
]

describe('data recipe set (spec 061)', () => {
  it('contains every planned recipe and ids are unique', () => {
    const ids = DATA_RECIPES.map((r) => r.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of NEEDED) expect(ids).toContain(id)
  })
  it('every recipe parses, body fits 1500-6000 chars, libs are known', () => {
    for (const r of DATA_RECIPES) {
      expect(() => Recipe.parse(r), r.id).not.toThrow()
      if (r.id === 'explainer-video') continue
      expect(r.body.length, r.id).toBeGreaterThanOrEqual(1500)
      expect(r.body.length, r.id).toBeLessThanOrEqual(6000)
      for (const l of r.libs) expect(CompositionLib.options).toContain(l)
    }
  })
  it('code samples have no remotion, network or http', () => {
    for (const r of DATA_RECIPES) {
      expect(r.body, r.id).not.toMatch(/from ['"]remotion/i)
      expect(r.body, r.id).not.toMatch(/useCurrentFrame|AbsoluteFill/)
      expect(r.body, r.id).not.toMatch(/fetch\(|XMLHttpRequest|https?:\/\//)
    }
  })
  it('libs match what the body uses', () => {
    for (const r of DATA_RECIPES) {
      if (/THREE\./.test(r.body)) expect(r.libs, r.id).toContain('three')
      if (/\bd3\./.test(r.body)) expect(r.libs, r.id).toContain('d3')
      if (/lottie/i.test(r.body)) expect(r.libs, r.id).toContain('lottie')
    }
  })
})
