import type { StorageService } from '../../storage/service'
import type { IpcHandlers } from '../register'

type Keys =
  | 'storage:usage'
  | 'storage:clearCaches'
  | 'storage:clearHistory'
  | 'storage:trashList'
  | 'storage:trashRestore'
  | 'storage:trashEmpty'
  | 'storage:export'
  | 'storage:exportCancel'

export const storageHandlers = (storage: StorageService): Pick<IpcHandlers, Keys> => ({
  'storage:usage': ({ fresh }) => storage.usage(fresh),
  'storage:clearCaches': (input) => storage.clearCaches(input),
  'storage:clearHistory': (input) => storage.clearHistory(input),
  'storage:trashList': () => storage.trashList(),
  'storage:trashRestore': ({ trashId }) => storage.trashRestore(trashId),
  'storage:trashEmpty': (input) => storage.trashEmpty(input),
  'storage:export': () => storage.export(),
  'storage:exportCancel': () => storage.exportCancel(),
})
