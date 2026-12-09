import type { MessageBlock } from '@shared/blocks'
import type { ToolHost } from '../agent/port'
import type { GenerationStore } from '../generations/store'
import type { SettingsStore } from '../settings/store'
import type { PageFetcher, Searcher } from './port'
import { createResearchStore } from './store'
import { createResearchTools } from './tool'

/** What the chat needs from research: the tools of a turn, the state for the agent and the source opener. */
export type ResearchWiring = {
  /** On only when the app switch and this generation's switch are both on. */
  isEnabled: (generationId: string) => Promise<boolean>
  /** The research tools of one agent turn; counters start at zero for each call. */
  tools: (
    generationId: string,
    io: {
      add: (block: MessageBlock) => Promise<void>
      patch: (blockId: string, patch: Record<string, unknown>) => Promise<void>
      signal: AbortSignal
    },
  ) => Pick<ToolHost, 'call'>
  /** The last 5 search texts of the generation, newest first. */
  recentQueries: (generationId: string) => Promise<string[]>
  /** True when a search or page read of the generation returned this address. */
  isSource: (generationId: string, url: string) => Promise<boolean>
  /** Opens a saved source in the default browser; throws for any other address. */
  openSource: (generationId: string, url: string) => Promise<void>
}

type Deps = {
  generations: GenerationStore
  settings: SettingsStore
  searcher: Searcher
  /** One page fetcher per generation, so the robots.txt cache lasts for the generation. */
  fetcher: (generationId: string) => PageFetcher
  openUrl: (url: string) => Promise<void>
}

/** Connects the research tools to the generation store, the app settings and the chat log. */
export function createResearchWiring({
  generations,
  settings,
  searcher,
  fetcher,
  openUrl,
}: Deps): ResearchWiring {
  const store = createResearchStore(generations.folder)
  const fetchers = new Map<string, PageFetcher>()
  const fetcherFor = (id: string): PageFetcher => {
    const found = fetchers.get(id) ?? fetcher(id)
    fetchers.set(id, found)
    return found
  }
  const isEnabled = async (id: string): Promise<boolean> =>
    (await settings.load()).research.enabled && (await generations.readSettings(id)).research

  /** Text the user wrote in this chat: messages and submitted form answers. */
  const userTexts = async (id: string): Promise<string[]> =>
    (await generations.readChat(id)).flatMap((b) => {
      if (b.type === 'text' && b.role === 'user') return [b.text]
      if (b.type === 'form' && b.values)
        return Object.values(b.values).filter((v): v is string => typeof v === 'string')
      return []
    })

  return {
    isEnabled,
    tools: (id, io) =>
      createResearchTools({
        generationId: id,
        store,
        searcher,
        fetcher: fetcherFor(id),
        isEnabled: () => isEnabled(id),
        userTexts: () => userTexts(id),
        noticeShown: async () =>
          (await generations.readChat(id)).some((b) => b.type === 'research' && b.notice === true),
        ...io,
      }),
    recentQueries: (id) => store.lastQueries(id, 5),
    isSource: (id, url) => store.hasSource(id, url),
    openSource: async (id, url) => {
      if (!/^https?:\/\//i.test(url) || !(await store.hasSource(id, url)))
        throw new Error('That address is not one of this chat’s research sources.')
      await openUrl(url)
    },
  }
}
