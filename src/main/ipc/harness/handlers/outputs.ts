import type { ActivityRun } from '@shared/assets/activity'
import type { outputsContract } from '@shared/ipc/harness/contract-outputs'
import type { CollectionService } from '../../../outputs/collections'
import type { OutputService } from '../../../outputs/service'
import type { StorageService } from '../../../assets/storage/service'
import type { HarnessHandlers } from '../register'

type OutputsChannel = keyof typeof outputsContract

export type OutputsHandlerDeps = {
  outputs: OutputService
  collections: CollectionService
  storage: StorageService
  activity: { list: (filter: { sessionId?: string }) => Promise<ActivityRun[]> }
}

/** `outputs:*`, `collections:*`, `storage:*`, `activity:list` (spec 053). Thin: every rule lives in the services. */
export const outputsHandlers = ({
  outputs,
  collections,
  storage,
  activity,
}: OutputsHandlerDeps): Pick<HarnessHandlers, OutputsChannel> => ({
  'outputs:list': (filter) => outputs.list(filter),
  'outputs:get': (ref) => outputs.get(ref),
  'outputs:rename': ({ title, ...ref }) => outputs.rename(ref, title),
  'outputs:export': ({ versionId, ...ref }) => outputs.export(ref, versionId),
  'outputs:delete': (ref) => outputs.delete(ref),
  'outputs:restore': ({ trashId }) => outputs.restore(trashId),
  'outputs:rollback': ({ to, ...ref }) => outputs.rollback(ref, to),

  'collections:list': () => collections.list(),
  'collections:create': ({ name }) => collections.create(name),
  'collections:rename': ({ id, name }) => collections.rename(id, name),
  'collections:delete': ({ id, items }) => collections.delete(id, items),
  'collections:addOutputs': ({ id, outputs: refs }) => collections.addOutputs(id, refs),
  'collections:removeOutputs': ({ id, outputs: refs }) => collections.removeOutputs(id, refs),

  'storage:usage': ({ fresh }) => storage.usage(fresh),
  'storage:trashList': () => storage.trashList(),
  'storage:trashRestore': ({ trashId }) => storage.trashRestore(trashId),
  'storage:trashEmpty': (input) => storage.trashEmpty(input),
  'storage:export': () => storage.export(),
  'storage:exportCancel': () => storage.exportCancel(),

  'activity:list': (filter) => activity.list(filter),
})
