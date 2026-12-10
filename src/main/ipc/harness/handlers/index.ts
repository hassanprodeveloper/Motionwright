import type { AppInfo } from '@shared/ipc/harness/contract-app'
import type { AppSettingsService } from '../../../boot/app-settings'
import type { ChatService } from '../../../sessions/chat/service'
import type { SessionService } from '../../../sessions/service'
import type { TabsService } from '../../../sessions/tabs-service'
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
 * Groups written by other workstreams in this folder: `engineHandlers` (W1, engine.ts), `toolsHandlers`
 * (W2), `jobsHandlers` (W3), `outputsHandlers` + `elementsHandlers` (W7), `brandHandlers` (W5). Phase 2
 * builds them from the real services and passes them here with `createW4Handlers(...)`.
 */
export type HandlerGroup = Partial<HarnessHandlers>

/**
 * AC-29: merges the groups and checks at runtime that every channel of `contract` is handled exactly
 * once: a missing channel or one handled by two groups throws an error naming every such channel. A
 * handler for a channel that is not in `contract` also throws.
 */
export function composeHandlers(
  contract: Record<string, unknown>,
  groups: HandlerGroup[],
): HarnessHandlers {
  const merged: Record<string, unknown> = {}
  const twice = new Set<string>()
  const unknown = new Set<string>()
  for (const group of groups) {
    for (const [channel, handler] of Object.entries(group)) {
      if (handler === undefined) continue
      if (!(channel in contract)) unknown.add(channel)
      if (channel in merged) twice.add(channel)
      merged[channel] = handler
    }
  }
  const missing = Object.keys(contract).filter((c) => !(c in merged))
  const problems = [
    missing.length ? `missing: ${missing.join(', ')}` : '',
    twice.size ? `handled twice: ${[...twice].join(', ')}` : '',
    unknown.size ? `not in the contract: ${[...unknown].join(', ')}` : '',
  ].filter(Boolean)
  if (problems.length)
    throw new Error(`IPC handlers do not match the contract (${problems.join('; ')})`)
  return merged as HarnessHandlers
}
