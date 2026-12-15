import { describe, expect, it } from 'vitest'
import { Recipe } from '@shared/motion-recipes'
import { CRAFT_RECIPES } from './index'

describe('craft recipes', () => {
  it('has the expected set and every recipe parses', () => {
    expect(CRAFT_RECIPES.length).toBeGreaterThanOrEqual(12)
    for (const r of CRAFT_RECIPES) expect(() => Recipe.parse(r), r.id).not.toThrow()
  })
  it('uses unique craft- ids in sorted order, group craft, no extra libs', () => {
    const ids = CRAFT_RECIPES.map((r) => r.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const r of CRAFT_RECIPES) {
      expect(r.id.startsWith('craft-')).toBe(true)
      expect(r.group).toBe('craft')
      expect(r.libs).toEqual([])
    }
    expect(ids).toEqual([...ids].sort())
  })
  it('keeps bodies in size and free of remotion code, fetch and urls', () => {
    for (const r of CRAFT_RECIPES) {
      expect(r.body.length, r.id).toBeGreaterThan(1500)
      expect(r.body.length, r.id).toBeLessThan(6000)
      expect(r.body.toLowerCase(), r.id).not.toContain('remotion')
      expect(r.body, r.id).not.toContain('fetch(')
      expect(r.body, r.id).not.toMatch(/https?:/)
      expect(r.body, r.id).not.toMatch(/setTimeout\(|Math\.random\(/)
    }
  })
  it('cites a pinned iart commit or is original', () => {
    for (const r of CRAFT_RECIPES) {
      if (r.source.kind === 'iart') expect(r.source.repo.startsWith('iart-ai/')).toBe(true)
    }
    expect(CRAFT_RECIPES.find((r) => r.id === 'craft-ui-morph')?.source.kind).toBe('original')
  })
})
