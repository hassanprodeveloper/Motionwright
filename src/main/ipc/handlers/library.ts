import type { LibraryService } from '../../library/service'
import type { IpcHandlers } from '../register'

export const libraryHandlers = (
  library: LibraryService,
): Pick<
  IpcHandlers,
  | 'library:list'
  | 'library:import'
  | 'library:rename'
  | 'library:usage'
  | 'library:delete'
  | 'library:previewUrl'
> => ({
  'library:list': ({ library: name }) => library.list(name),
  'library:import': ({ library: name }) => library.import(name),
  'library:rename': ({ library: name, id, name: next }) => library.rename(name, id, next),
  'library:usage': ({ library: name, id }) => library.usage(name, id),
  'library:delete': ({ library: name, id }) => library.remove(name, id),
  'library:previewUrl': ({ library: name, id }) => library.previewUrl(name, id),
})
