import { statfs } from 'node:fs/promises'
import { createActivityService } from '../../assets/activity/derive'
import { createStorageService } from '../../assets/storage/service'
import type { createTrash } from '../../assets/trash/store'
import type { createOutputStore } from '../../outputs/store'
import type { JobQueue } from '../ports'
import type { Busy } from './busy'
import type { Core } from './core'
import type { HarnessDeps } from './types'

type Shared = {
  now: () => Date
  trash: ReturnType<typeof createTrash>
  outputFiles: ReturnType<typeof createOutputStore>
  sessionTitles: () => Promise<Map<string, string>>
}

/** Storage (usage, export) and activity services of the assets group. */
export function composeStorage(
  deps: HarnessDeps,
  core: Core,
  busy: Busy,
  jobs: () => Pick<JobQueue, 'list'>,
  { now, trash, outputFiles, sessionTitles }: Shared,
) {
  const { native } = deps
  const storage = createStorageService({
    root: deps.root,
    now,
    freeBytes: async () => {
      const s = await statfs(deps.root)
      return s.bavail * s.bsize
    },
    trash,
    isBusy: busy.isBusy,
    titles: async () => ({
      sessionTitles: await sessionTitles(),
      outputs: new Map(
        (await outputFiles.list()).map(
          (o) => [`${o.sessionId}/${o.id}`, { title: o.title, current: o.current }] as const,
        ),
      ),
    }),
    dialog: native.exportTarget,
    appVersion: deps.appVersion,
    emit: (progress) => deps.push('storage:exportProgress', progress),
  })
  const activity = createActivityService({
    logs: core.readers.logs,
    jobs: (filter) => jobs().list(filter),
  })
  return { storage, activity }
}
