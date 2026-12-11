import { z } from 'zod'
import { QUERY_MAX, QUERY_MIN } from '@shared/research'
import type { SearchResult } from '@shared/research'
import { ToolManifest } from '@shared/tools/manifest'
import { defineTool } from '../../types'
import type { ToolContext } from '../../types'
import type { ResearchDeps } from './ports'
import {
  queryKey,
  readSearches,
  researchLock,
  takeNotice,
  useTurnSlot,
  writeSearches,
} from './store'
import {
  MAX_SEARCHES_PER_TURN,
  OFF_MESSAGE,
  queryGuard,
  sanitizeResults,
  wrapResults,
} from './text'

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

type Gate = { cached: SearchResult[] } | { refused: string } | { run: true }

/** Cache lookup and the per-turn cap, together, under the session lock. */
const gate = (ctx: ToolContext, key: string): Promise<Gate> =>
  researchLock.run(ctx.session.id, async (): Promise<Gate> => {
    const hit = (await readSearches(ctx.sessionDir))[key]
    if (hit) return { cached: hit.results }
    if (!useTurnSlot(ctx.turnId, 'search', MAX_SEARCHES_PER_TURN))
      return { refused: `Only ${MAX_SEARCHES_PER_TURN} searches are allowed per turn.` }
    return { run: true }
  })

const block = (ctx: ToolContext, query: string, notice: boolean) => ({
  type: 'research' as const,
  at: Date.now(),
  id: crypto.randomUUID(),
  kind: 'search' as const,
  query,
  state: 'searching' as const,
  sources: [],
  ...(notice ? { notice } : {}),
})

export const createSearchWeb = (deps: ResearchDeps) =>
  defineTool({
    manifest: searchWebManifest,
    input: SearchWebInput,
    run: async ({ query }, ctx) => {
      if (!(await deps.isEnabled())) return { status: 'error', error: OFF_MESSAGE }
      const guarded = queryGuard(query)
      if (!guarded.ok)
        return {
          status: 'error',
          error: guarded.error,
          fix: 'Search again with plain topic words.',
        }
      const key = queryKey(query)
      const g = await gate(ctx, key)
      if ('refused' in g)
        return { status: 'error', error: g.refused, fix: 'Continue with what you already have.' }
      const notice = await researchLock.run(ctx.session.id, () => takeNotice(ctx.sessionDir))
      const shown = block(ctx, query, notice)
      if ('cached' in g) {
        await ctx.emit({ ...shown, state: 'done', sources: g.cached, fromCache: true })
        return { status: 'ok', summary: wrapResults(g.cached), handles: [] }
      }
      await ctx.emit(shown)
      const found = await deps.searcher.search(query, ctx.signal)
      if (!found.ok) {
        await ctx.patchBlock(shown.id, { state: 'failed', error: found.error })
        return {
          status: 'error',
          error: `Search failed: ${found.error} Continue without search.`,
          fix: 'Continue without search, using what the user told you.',
        }
      }
      const results = sanitizeResults(found.results)
      await researchLock.run(ctx.session.id, async () => {
        const all = await readSearches(ctx.sessionDir)
        all[key] = { query, at: new Date().toISOString(), results }
        await writeSearches(ctx.sessionDir, all)
      })
      await ctx.patchBlock(shown.id, { state: 'done', sources: results })
      return { status: 'ok', summary: wrapResults(results), handles: [] }
    },
  })
