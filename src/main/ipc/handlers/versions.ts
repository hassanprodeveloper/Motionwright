import type { ChatService } from '../../chat/types'
import type { VersionStore } from '../../versions/store'
import type { IpcHandlers } from '../register'

export const versionHandlers = (
  versions: VersionStore,
  chat: ChatService,
): Pick<IpcHandlers, 'versions:list' | 'versions:detail' | 'versions:rollback'> => ({
  'versions:list': ({ id }) => versions.list(id),
  'versions:detail': ({ id, versionId }) => versions.detail(id, versionId),
  'versions:rollback': ({ id, to }) => chat.rollback(id, to),
})
