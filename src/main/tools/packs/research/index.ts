import { PackManifest } from '@shared/tools/manifest'
import type { PackDefinition } from '../../types'
import { createFetchPage } from './fetch-page'
import { liveResearchDeps } from './ports'
import type { ResearchDeps } from './ports'
import { createSearchWeb } from './search-web'
import { RESEARCH_SKILL } from './skill'

export const researchManifest = PackManifest.parse({
  id: 'research',
  title: 'Research',
  summary:
    'Web search and page reading for ideas, trends and references; on by default, can be turned off in Settings.',
  tier: 'free',
  version: '1.0.0',
  requires: [{ kind: 'setting', id: 'research' }],
})

/** The research pack (spec 052, ADR 0012). Web text is untrusted data. */
export const createResearchPack = (deps: ResearchDeps): PackDefinition => ({
  manifest: researchManifest,
  skill: RESEARCH_SKILL,
  tools: [createSearchWeb(deps), createFetchPage(deps)],
})

export const pack: PackDefinition = createResearchPack(liveResearchDeps)
