import type { ChatService } from '../../chat/service'
import type { IpcHandlers } from '../register'

export const chatHandlers = (
  chat: ChatService,
): Pick<IpcHandlers, 'chat:open' | 'chat:send' | 'chat:retry' | 'chat:cancel'> => ({
  'chat:open': ({ id }) => chat.open(id),
  'chat:send': ({ id, message }) => chat.send(id, message),
  'chat:retry': ({ id }) => chat.retry(id),
  'chat:cancel': ({ id }) => chat.cancel(id),
})
