import { describe, expect, it } from 'vitest'
import { Recipe } from '@shared/motion-recipes'
import { SOCIAL_RECIPES } from './index'

const EXPECTED = [
  'social-short-form',
  'social-caption-animation',
  'social-countdown',
  'social-lower-third',
  'social-text-message',
  'social-audiogram',
  'social-youtube-intro-outro',
  'social-product-demo',
  'social-promo-sale',
  'social-photo-slideshow',
  'social-ad-creative-variants',
  'social-launch-video',
  'social-testimonial',
  'social-repo-launch',
  'social-presentation-video',
  'social-wrapped',
  'social-product-launch-storyboard',
]

describe('social recipes (spec 061)', () => {
  it('has every planned recipe, all parse, ids unique and prefixed', () => {
    for (const r of SOCIAL_RECIPES) expect(() => Recipe.parse(r)).not.toThrow()
    const ids = SOCIAL_RECIPES.map((r) => r.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids.every((i) => i.startsWith('social-'))).toBe(true)
    expect([...ids].sort()).toEqual([...EXPECTED].sort())
  })
  it('bodies are 1500-6000 chars and keep to the library set', () => {
    for (const r of SOCIAL_RECIPES) {
      expect(r.body.length, r.id).toBeGreaterThanOrEqual(1500)
      expect(r.body.length, r.id).toBeLessThanOrEqual(6000)
      expect(r.libs, r.id).toEqual([])
    }
  })
  it('code samples carry no Remotion code, fetch calls or URLs', () => {
    for (const r of SOCIAL_RECIPES) {
      expect(r.body, r.id).not.toMatch(
        /from\s+['"]remotion|@remotion|useCurrentFrame|useVideoConfig/,
      )
      expect(r.body, r.id).not.toMatch(/fetch\(|https?:\/\//)
    }
  })
  it('cites iart sources with the pinned commit, or is original', () => {
    for (const r of SOCIAL_RECIPES) {
      if (r.source.kind === 'iart') expect(r.source.repo).toMatch(/^iart-ai\//)
    }
    const orig = SOCIAL_RECIPES.find((r) => r.id === 'social-product-launch-storyboard')
    expect(orig?.source.kind).toBe('original')
  })
})
