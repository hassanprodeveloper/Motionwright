import type { MediaService } from '../../library/media-service'
import type { IpcHandlers } from '../register'

export const mediaHandlers = (
  media: MediaService,
): Pick<
  IpcHandlers,
  | 'library:mediaList'
  | 'library:mediaImport'
  | 'library:mediaAdd'
  | 'library:mediaRename'
  | 'library:mediaUsage'
  | 'library:mediaDelete'
> => ({
  'library:mediaList': () => media.list(),
  'library:mediaImport': () => media.import(),
  'library:mediaAdd': ({ name, data }) => media.add(name, data),
  'library:mediaRename': ({ id, name }) => media.rename(id, name),
  'library:mediaUsage': ({ id }) => media.usage(id),
  'library:mediaDelete': ({ id }) => media.remove(id),
})
