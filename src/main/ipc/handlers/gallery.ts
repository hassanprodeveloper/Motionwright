import type { IpcHandlers } from '../register'

const pending = (): never => {
  throw new Error('The gallery is not wired yet.')
}

/** Placeholder until the gallery service lands; replaced in the wiring task. */
export const galleryHandlers: Pick<
  IpcHandlers,
  'gallery:list' | 'gallery:rename' | 'gallery:export' | 'gallery:delete' | 'gallery:restore'
> = {
  'gallery:list': pending,
  'gallery:rename': pending,
  'gallery:export': pending,
  'gallery:delete': pending,
  'gallery:restore': pending,
}
