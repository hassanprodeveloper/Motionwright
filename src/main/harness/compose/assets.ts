import { randomUUID } from 'node:crypto'
import { mkdir, statfs, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { ElementView } from '@shared/assets/library'
import { createAttachmentService } from '../../assets/attachments/service'
import { createAttachmentStore } from '../../assets/attachments/store'
import { createActivityService } from '../../assets/activity/derive'
import { createStorageService } from '../../assets/storage/service'
import { createTrash, registerSessionRestore } from '../../assets/trash/store'
import { createElementResolver } from '../../elements/resolve'
import { createPackVoices } from '../../elements/pack-voices'
import { createElementService } from '../../elements/service'
import { createElementStore } from '../../elements/store'
import { createTurnInputResolver } from '../../elements/turn-input'
import { createCollectionService } from '../../outputs/collections'
import { previewFile } from '../../outputs/gallery'
import { createOutputService } from '../../outputs/service'
import { createOutputStore } from '../../outputs/store'
import { createThumbnailer } from '../../outputs/thumbnail'
import { restoreKit } from '../../tools/packs/brand-kit/store'
import { registerBrandKitRestore } from './brand-restore'
import type { JobQueue } from '../ports'
import type { Busy } from './busy'
import type { Core } from './core'
import type { HarnessDeps } from './types'

/**
 * The W7 services (trash, outputs, collections, elements, attachments, storage, activity) on the core, wired
 * against their current signatures. `queue` is passed as a getter: the queue needs the outputs built here.
 */
export function composeAssets(
  deps: HarnessDeps,
  core: Core,
  busy: Busy,
  jobs: () => Pick<JobQueue, 'list'>,
) {
  const { dataDir, native } = deps
  const now = deps.now ? () => new Date(deps.now?.() ?? 0) : () => new Date()
  const newId = deps.newId ?? randomUUID
  const modulePath = (id: string) => deps.modules.pathOf(id)

  const trash = deps.overrides?.trash ?? createTrash({ dataDir, now, newId })
  registerSessionRestore(trash, core.bus.sessionsChanged)
  registerBrandKitRestore(trash, dataDir)
  const outputFiles = deps.overrides?.outputs ?? createOutputStore({ dataDir, now, newId, trash })
  const sessionTitles = async () =>
    new Map((await core.store.list()).map((s) => [s.id, s.title] as const))

  const run = async (bin: string, args: string[], signal?: AbortSignal): Promise<void> => {
    const r = await deps.host.run(
      { file: bin, args },
      { signal: signal ?? new AbortController().signal },
    )
    if (r.code !== 0) throw new Error(r.stderr || `${bin} exited with ${r.code}`)
  }
  const outputs = createOutputService({
    store: outputFiles,
    trash,
    sessionTitles,
    isBusy: busy.isBusy,
    markRemoved: core.readers.markRemoved,
    thumbnailer: createThumbnailer({ modulePath, run }),
    restoreKit: restoreKit(dataDir, outputFiles),
    dialog: native.saveFile,
    folder: native.chooseFolder,
    changed: (sessionId) => deps.push('outputs:changed', sessionId ? { sessionId } : {}),
  })
  const collections = createCollectionService({
    dataDir,
    now,
    newId,
    outputs: outputFiles,
    trash,
    isBusy: busy.isBusy,
    coverOf: async (ref) => {
      const output = await outputFiles.get(ref.sessionId, ref.outputId)
      const file = output ? previewFile(output) : undefined
      return file ? `app-media://output/${ref.sessionId}/${ref.outputId}/${file}` : undefined
    },
  })

  const elementStore = createElementStore({ dataDir, now, newId, trash })
  const packs = createPackVoices({
    toolsDir: join(deps.root, 'tools'),
    installed: async () => (await modulePath('voice-pack')) !== undefined,
  })
  const elements = deps.overrides?.elements ?? createElementResolver({ store: elementStore, packs })
  const elementService = createElementService({
    store: elementStore,
    packs,
    outputs: outputFiles,
    pickFiles: native.pickElementFiles,
    probe: native.probe,
    mentionCounts: core.readers.mentionCounts,
    writeTemp: async (name, data) => {
      const dir = join(dataDir, 'tmp', newId())
      await mkdir(dir, { recursive: true })
      const file = join(dir, name.replace(/[\\/]/g, '-'))
      await writeFile(file, data)
      return file
    },
    changed: (kind) => deps.push('elements:changed', kind ? { kind } : {}),
  })
  const viewOf = async (id: string): Promise<ElementView> => {
    const view = (await elementService.list()).find((v) => v.id === id)
    if (!view) throw new Error('That element is no longer in the library.')
    return view
  }
  const attachments =
    deps.overrides?.attachments ??
    createAttachmentService({
      store: createAttachmentStore({ dataDir, images: native.imageTools, newId }),
      images: native.imageTools,
      elements: elementStore,
      isSent: core.readers.isSent,
      pickFiles: native.pickImages,
      viewOf,
    })
  const resolveInput =
    deps.overrides?.resolveInput ?? createTurnInputResolver({ attachments, elements })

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
  return {
    trash,
    outputFiles,
    outputs,
    collections,
    elements,
    elementService,
    attachments,
    resolveInput,
    storage,
    activity,
  }
}

export type Assets = ReturnType<typeof composeAssets>
