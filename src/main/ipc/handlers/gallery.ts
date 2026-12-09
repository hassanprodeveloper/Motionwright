import type { GalleryService } from '../../gallery/service'
import type { IpcHandlers } from '../register'

export const galleryHandlers = (
  gallery: GalleryService,
): Pick<
  IpcHandlers,
  'gallery:list' | 'gallery:rename' | 'gallery:export' | 'gallery:delete' | 'gallery:restore'
> => ({
  'gallery:list': () => gallery.list(),
  'gallery:rename': ({ id, title }) => gallery.rename(id, title),
  'gallery:export': ({ id, versionId }) => gallery.export(id, versionId),
  'gallery:delete': ({ id }) => gallery.delete(id),
  'gallery:restore': ({ trashId }) => gallery.restore(trashId),
})
