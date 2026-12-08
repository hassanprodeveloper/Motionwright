import { agentTools } from '@shared/agent-tools'
import type { ToolHost } from '../agent/port'
import { fetchPage } from './tool-page'
import { searchWeb } from './tool-search'
import { fail } from './tool-kit'
import type { ResearchDeps, Turn } from './tool-kit'

/**
 * The research tools of one agent turn (spec 011): search_web and fetch_page. A new host is made per turn,
 * so the per-turn caps start at zero. It writes only to `<generation>/research/` and the chat log.
 */
export function createResearchTools(deps: ResearchDeps): Pick<ToolHost, 'call'> {
  const turn: Turn = { searches: 0, pages: 0, noticed: false }
  return {
    call: async (name, raw) => {
      if (name === 'search_web') {
        const parsed = agentTools.search_web.safeParse(raw)
        return parsed.success ? searchWeb(deps, turn, parsed.data.query) : fail('Invalid search.')
      }
      if (name === 'fetch_page') {
        const parsed = agentTools.fetch_page.safeParse(raw)
        return parsed.success ? fetchPage(deps, turn, parsed.data.url) : fail('Invalid address.')
      }
      return fail(`Unknown research tool: ${name}`)
    },
  }
}
