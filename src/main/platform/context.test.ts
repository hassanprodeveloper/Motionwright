import { describe, expect, it } from 'vitest'
import { bundledBrain } from './index'
import { platformGuidanceText } from './context'

describe('platformGuidanceText', () => {
  it('is the guide followed by every official fact with its page and fetch date', () => {
    const g = bundledBrain().guidance({ destination: 'youtube-video' })
    if (!g) throw new Error('expected guidance')
    const text = platformGuidanceText(g)
    expect(text).toContain(g.guide)
    expect(text).toContain('Official facts (from YouTube help pages;')
    for (const f of g.facts) {
      expect(text).toContain(f.text)
      expect(text).toContain(`${f.url}, fetched ${f.fetched}`)
    }
  })
  it('stays small enough for the context budget', () => {
    const g = bundledBrain().guidance({ destination: 'youtube-short' })
    expect(platformGuidanceText(g ?? { guide: '', facts: [] }).length).toBeLessThan(5000)
  })
})
