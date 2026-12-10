import type { AppInfo } from '@shared/ipc/harness/contract-app'
import type { AppSettingsService } from '../../../boot/app-settings'
import type { ChatService } from '../../../sessions/chat/service'
import type { SessionService } from '../../../sessions/service'
import type { TabsService } from '../../../sessions/tabs-service'
import { notImplemented } from '../../../harness/not-implemented'
import type { HarnessHandlers } from '../register'
import { appHandlers } from './app'
import { chatHandlers } from './chat'
import { sessionHandlers } from './sessions'

export type W4Services = {
  sessions: SessionService
  tabs: TabsService
  chat: ChatService
  settings: AppSettingsService
  info: () => AppInfo
}

/** W4's own handler groups (sessions, chat, app). */
export const createW4Handlers = (s: W4Services) => ({
  ...sessionHandlers(s.sessions, s.tabs),
  ...chatHandlers(s.chat),
  ...appHandlers(s.settings, s.info),
})

/**
 * Groups written by other workstreams in this folder: `engine.ts` (W1), `tools.ts` (W2), `jobs.ts`
 * (W3), `outputs.ts` + `elements.ts` (W7), `brand.ts` (W5). Each exports a factory returning
 * `Pick<HarnessHandlers, '<its channels>'>`; P0-2 imports them here by name.
 */
export type OtherGroups = Partial<HarnessHandlers>[]

/**
 * Composes every group into the full table (P0-2). The return type is `HarnessHandlers`, so once every
 * workstream's group is passed TypeScript fails when a harness channel has no handler.
 * A channel handled by two groups throws an error naming the channel (AC-29).
 */
export function composeHandlers(
  w4: ReturnType<typeof createW4Handlers>,
  others: OtherGroups,
): HarnessHandlers {
  return notImplemented(`composeHandlers(${Object.keys(w4).length}, ${others.length})`)
}
