import type { MessageBlock } from '@shared/blocks'
import type { ToolResult } from '../agent/port'
import type { PageFetcher, Searcher } from './port'
import type { ResearchStore } from './store'

export const MAX_SEARCHES_PER_TURN = 3
export const MAX_PAGES_PER_TURN = 3

export const OFF_MESSAGE = 'Research is turned off. Do not search; use what the user told you.'

export type ResearchDeps = {
  generationId: string
  store: ResearchStore
  searcher: Searcher
  fetcher: PageFetcher
  /** Global switch and this generation's switch, both read at call time. */
  isEnabled: () => Promise<boolean>
  /** Text the user wrote in the chat (for addresses they gave). */
  userTexts: () => Promise<string[]>
  /** True when an earlier research block of this generation already carried the notice. */
  noticeShown: () => Promise<boolean>
  add: (block: MessageBlock) => Promise<void>
  patch: (blockId: string, patch: Record<string, unknown>) => Promise<void>
  /** The agent turn's signal; cancelling the turn stops the search or the page read. */
  signal: AbortSignal
}

export const fail = (error: string): ToolResult => ({ ok: false, error })
export const ok = (message: string): ToolResult => ({ ok: true, message })

/** Counters for one agent turn. */
export type Turn = { searches: number; pages: number; noticed: boolean }
