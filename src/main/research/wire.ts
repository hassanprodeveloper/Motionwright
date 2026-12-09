import { app, shell } from 'electron'
import type { ClaudeService } from '../claude/service'
import type { GenerationStore } from '../generations/store'
import type { SettingsStore } from '../settings/store'
import { createClaudeSearcher } from './claude-searcher'
import { createHttpPageFetcher } from './http-page-fetcher'
import { createResearchWiring } from './wiring'
import type { ResearchWiring } from './wiring'

/** Real-process research: the user's own Claude CLI for search, Node http(s) for pages, the default browser for sources. */
export function createRealResearch(deps: {
  generations: GenerationStore
  settings: SettingsStore
  claude: ClaudeService
}): ResearchWiring {
  return createResearchWiring({
    generations: deps.generations,
    settings: deps.settings,
    searcher: createClaudeSearcher({
      claudePath: async () => {
        const s = await deps.claude.getStatus()
        return s.state === 'ready' ? s.path : undefined
      },
    }),
    fetcher: () => createHttpPageFetcher({ userAgent: `Motionwright/${app.getVersion()}` }),
    openUrl: (url) => shell.openExternal(url),
  })
}
