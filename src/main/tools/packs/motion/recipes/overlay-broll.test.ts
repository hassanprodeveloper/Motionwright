import { describe, expect, it } from 'vitest'
import { Recipe } from '@shared/motion-recipes'
import { BROLL_RECIPE } from './overlay-broll'

describe('overlay-talking-head-broll recipe (spec 061 S6)', () => {
  it('parses and is credited to the pinned iart skill', () => {
    const r = Recipe.parse(BROLL_RECIPE)
    expect(r.id).toBe('overlay-talking-head-broll')
    expect(r.source).toMatchObject({ kind: 'iart', commit: 'bcd5674' })
    expect(r.libs).toEqual([])
  })
  it('names the tools and the timing rules the code enforces', () => {
    for (const w of ['video_transcribe', 'video_broll', '0.2 s', '1.5 s', '0.4 s'])
      expect(BROLL_RECIPE.body).toContain(w)
  })
})
