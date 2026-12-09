import { describe, expect, it } from 'vitest'
import { Issue } from '@shared/platform'
import type { PlatformBrain } from './brain-port'

/** The contract every PlatformBrain adapter must pass (ADR 0003: one contract suite per capability). */
export function runBrainContract(
  name: string,
  make: () => PlatformBrain,
  supported = 'youtube-video' as const,
): void {
  describe(`PlatformBrain contract: ${name}`, () => {
    it('gives guidance with sourced facts for a supported destination', () => {
      const g = make().guidance({ destination: supported })
      expect(g?.guide.trim().length).toBeGreaterThan(0)
      expect(g?.facts.length).toBeGreaterThan(0)
      for (const f of g?.facts ?? []) expect(f.url).toMatch(/^https:\/\//)
    })
    it('gives no guidance and no issues for a destination without a pack', () => {
      const b = make()
      expect(b.guidance({ destination: 'poster' })).toBeNull()
      expect(b.check({ destination: 'poster', title: 'x'.repeat(500) })).toEqual([])
    })
    it('finds nothing wrong with valid metadata', () => {
      expect(make().check({ destination: supported, title: 'A fine title' })).toEqual([])
    })
    it('returns schema-valid issues with an official source for bad metadata', () => {
      const issues = make().check({
        destination: supported,
        title: 'x'.repeat(101),
        description: 'y'.repeat(5001),
        chapters: [{ time: '00:05', title: 'Start' }],
      })
      expect(issues.length).toBeGreaterThanOrEqual(3)
      for (const i of issues) expect(Issue.safeParse(i).success).toBe(true)
    })
  })
}
