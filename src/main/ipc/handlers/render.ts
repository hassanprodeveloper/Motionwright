import type { ChatService } from '../../chat/types'
import type { IpcHandlers } from '../register'

export const renderHandlers = (
  chat: ChatService,
): Pick<IpcHandlers, 'render:cancel' | 'render:retry'> => ({
  'render:cancel': ({ id }) => chat.cancel(id),
  'render:retry': ({ id }) => chat.retryRender(id),
})
