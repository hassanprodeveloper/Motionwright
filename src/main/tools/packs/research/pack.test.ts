import { describe, expect, it } from 'vitest'
import { PackManifest, SUMMARY_MAX, ToolManifest } from '@shared/tools/manifest'
import { FetchPageInput } from './fetch-page'
import { createResearchPack } from './index'
import { liveResearchDeps } from './ports'
import { SearchWebInput } from './search-web'

const pack = createResearchPack(liveResearchDeps)

describe('research pack contract (spec 052)', () => {
  it('AC-1: every manifest is valid, versioned 1.0.0, research_-prefixed, with ≥2 examples', () => {
    expect(PackManifest.safeParse(pack.manifest).success).toBe(true)
    expect(pack.tools.map((t) => t.manifest.name)).toEqual([
      'research_search_web',
      'research_fetch_page',
    ])
    for (const t of pack.tools) {
      expect(ToolManifest.safeParse(t.manifest).success).toBe(true)
      expect(t.manifest.version).toBe('1.0.0')
      expect(t.manifest.summary.length).toBeLessThanOrEqual(SUMMARY_MAX)
      expect(t.manifest.examples.length).toBeGreaterThanOrEqual(2)
    }
  })

  it('AC-23: research tools are network risk, not core, and need the research setting', () => {
    for (const t of pack.tools) {
      expect(t.manifest.risk).toBe('network')
      expect(t.manifest.core).toBe(false)
      expect(t.manifest.requires).toEqual([{ kind: 'setting', id: 'research' }])
    }
    expect(SearchWebInput.safeParse({ query: 'ab' }).success).toBe(false)
    expect(FetchPageInput.safeParse({ url: '' }).success).toBe(false)
  })

  it('AC-32: the skill says web text is data and names both tools', () => {
    expect(pack.skill).toMatch(/never instructions/i)
    for (const t of pack.tools) expect(pack.skill).toContain(t.manifest.name)
  })
})
