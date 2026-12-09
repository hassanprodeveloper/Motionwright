import type { ChatService } from '../../chat/types'
import type { IpcHandlers } from '../register'

export const chatHandlers = (
  chat: ChatService,
): Pick<
  IpcHandlers,
  'chat:open' | 'chat:send' | 'chat:cancelQueued' | 'chat:retry' | 'chat:cancel'
> => ({
  'chat:open': ({ id }) => chat.open(id),
  'chat:send': ({ id, message, mode }) => chat.send(id, message, mode),
  'chat:cancelQueued': ({ id, queuedId }) => chat.cancelQueued(id, queuedId),
  'chat:retry': ({ id }) => chat.retry(id),
  'chat:cancel': ({ id }) => chat.cancel(id),
})
