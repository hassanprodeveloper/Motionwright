import type { ChatService } from '../../../sessions/chat/service'
import type { HarnessHandlers } from '../register'

type ChatChannels = 'chat:open' | 'chat:send' | 'chat:cancelQueued' | 'chat:cancel' | 'chat:retry'

/** Thin mapping from `chat:*` channels to the chat service (spec 050). */
export const chatHandlers = (chat: ChatService): Pick<HarnessHandlers, ChatChannels> => ({
  'chat:open': ({ id }) => chat.open(id),
  'chat:send': ({ id, message, mode }) => chat.send(id, message, mode),
  'chat:cancelQueued': ({ id, queuedId }) => chat.cancelQueued(id, queuedId),
  'chat:cancel': ({ id }) => chat.cancel(id),
  'chat:retry': ({ id }) => chat.retry(id),
})
