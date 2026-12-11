import type { SessionService } from '../../../sessions/service'
import type { TabsService } from '../../../sessions/tabs-service'
import type { HarnessHandlers } from '../register'

type SessionChannels =
  | 'sessions:list'
  | 'sessions:create'
  | 'sessions:get'
  | 'sessions:rename'
  | 'sessions:delete'
  | 'sessions:markRead'
  | 'sessions:tabs'
  | 'sessions:openTab'
  | 'sessions:closeTab'
  | 'sessions:reorderTabs'
  | 'sessions:activateTab'

/** Thin mapping from `sessions:*` channels to the services (spec 050). */
export const sessionHandlers = (
  sessions: SessionService,
  tabs: TabsService,
): Pick<HarnessHandlers, SessionChannels> => ({
  'sessions:list': () => sessions.list(),
  'sessions:create': ({ message }) => sessions.create({ message }),
  'sessions:get': async ({ id }) => (await sessions.get(id)) ?? null,
  'sessions:rename': ({ id, title }) => sessions.rename(id, title),
  'sessions:delete': ({ id }) => sessions.delete(id),
  'sessions:markRead': ({ id }) => sessions.markRead(id),
  'sessions:tabs': () => tabs.read(),
  'sessions:openTab': ({ id, closeId }) => tabs.open(id, closeId),
  'sessions:closeTab': ({ id }) => tabs.close(id),
  'sessions:reorderTabs': ({ open }) => tabs.reorder(open),
  'sessions:activateTab': ({ id }) => tabs.activate(id),
})
