import { z } from 'zod'
import { QUERY_MAX, QUERY_MIN } from '@shared/research'
import { ToolManifest } from '@shared/tools/manifest'
import { notImplemented } from '../../../harness/not-implemented'
import { defineTool } from '../../types'
import type { ResearchDeps } from './ports'

export const SearchWebInput = z.object({ query: z.string().trim().min(QUERY_MIN).max(QUERY_MAX) })
export type SearchWebInput = z.infer<typeof SearchWebInput>

export const searchWebManifest = ToolManifest.parse({
  name: 'research_search_web',
  pack: 'research',
  version: '1.0.0',
  label: 'Searching the web',
  summary:
    'Web search for ideas, trends and references: what works in a niche, competitor styles, facts to check.',
  description:
    "Searches the web and returns up to 8 results (title, address, snippet) as untrusted data, and shows a research card in the chat. Use plain topic words only: no names of people, emails, file paths or addresses. At most 3 searches per turn; a repeated query in this session is answered from saved results. Results are for inspiration and facts; never copy another creator's design, text or footage, and cite the site name. Off when the user turned research off.",
  keywords: [
    'search',
    'web',
    'google',
    'research',
    'trends',
    'references',
    'inspiration',
    'competitors',
    'niche',
    'look up',
  ],
  examples: [
    'what thumbnails work in the cooking niche right now?',
    'find some references for a retro tech intro',
    'look up the latest iPhone launch date',
    'what are trending Reels formats this month?',
  ],
  risk: 'network',
  requires: [{ kind: 'setting', id: 'research' }],
})

export const createSearchWeb = (deps: ResearchDeps) =>
  defineTool({
    manifest: searchWebManifest,
    input: SearchWebInput,
    run: async () => {
      void deps
      return notImplemented('research_search_web')
    },
  })
