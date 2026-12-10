import { mkdir, rename, rm } from 'node:fs/promises'
import { dirname, join, relative } from 'node:path'
import type { TrashKind } from '@shared/assets/storage'
import type { RestoreHook, TrashDeps, TrashMeta, TrashStore } from './types'
import { exists, sizeOf } from '../disk'
import {
  contentPath,
  expiresAt,
  itemDir,
  parseKind,
  readAll,
  readMeta,
  toItem,
  writeMeta,
} from './meta'

export type { RestoreHook, TrashDeps, TrashMeta, TrashStore } from './types'

/**
 * The one trash of the app (ADR 0009). `restore` moves content back to its origins and refuses when
 * something already exists there; then it runs the hook of the item's kind. Kernel `empty()` = `drop({})`.
 */
export function createTrash(deps: TrashDeps): TrashStore {
  const { dataDir } = deps
  const hooks = new Map<TrashKind, RestoreHook>()

  const putMany: TrashStore['putMany'] = async (paths, meta) => {
    const kind = parseKind(meta.kind)
    const id = deps.newId()
    const record: TrashMeta = {
      id,
      kind,
      title: meta.title,
      deletedAt: deps.now().toISOString(),
      origins: paths.map((p) => relative(dataDir, p)),
      ...(meta.extra ? { extra: meta.extra } : {}),
    }
    await writeMeta(dataDir, record)
    await mkdir(join(itemDir(dataDir, id), 'content'), { recursive: true })
    const moved: number[] = []
    try {
      for (const [i, path] of paths.entries()) {
        await rename(path, contentPath(dataDir, id, i))
        moved.push(i)
      }
    } catch (error) {
      for (const i of moved) await rename(contentPath(dataDir, id, i), paths[i] ?? '')
      await rm(itemDir(dataDir, id), { recursive: true, force: true })
      throw error
    }
    return id
  }

  const bytesOf = (id: string): Promise<number> => sizeOf(join(itemDir(dataDir, id), 'content'))

  const drop: TrashStore['drop'] = async ({ trashId, dryRun = false }) => {
    const chosen = trashId ? [await find(trashId)] : await readAll(dataDir)
    let bytes = 0
    for (const meta of chosen) {
      bytes += await bytesOf(meta.id)
      if (!dryRun) await rm(itemDir(dataDir, meta.id), { recursive: true, force: true })
    }
    return { bytes }
  }

  const find = async (id: string): Promise<TrashMeta> => {
    const meta = await readMeta(dataDir, id)
    if (!meta) throw new Error('This item is no longer in the trash.')
    return meta
  }

  return {
    put: async (path, meta) => putMany([path], { kind: parseKind(meta.kind), title: meta.title }),
    putMany,
    restore: async (trashId) => {
      const meta = await find(trashId)
      const targets = meta.origins.map((o) => join(dataDir, o))
      for (const target of targets)
        if (await exists(target))
          throw new Error(`"${meta.title}" already exists; nothing was restored.`)
      for (const [i, target] of targets.entries()) {
        await mkdir(dirname(target), { recursive: true })
        await rename(contentPath(dataDir, trashId, i), target)
      }
      await rm(itemDir(dataDir, trashId), { recursive: true, force: true })
      const hook = hooks.get(meta.kind)
      if (hook) await hook(targets[0] ?? dataDir, meta).catch(() => undefined)
    },
    empty: async () => {
      await drop({})
    },
    list: async () => Promise.all((await readAll(dataDir)).map((m) => toItem(dataDir, m))),
    get: (trashId) => readMeta(dataDir, trashId),
    onRestore: (kind, hook) => {
      hooks.set(parseKind(kind), hook)
    },
    drop,
    sweep: async () => {
      const now = deps.now().getTime()
      const due = (await readAll(dataDir)).filter((m) => Date.parse(expiresAt(m)) <= now)
      let bytes = 0
      for (const meta of due) {
        bytes += await bytesOf(meta.id)
        await rm(itemDir(dataDir, meta.id), { recursive: true, force: true })
      }
      return { count: due.length, bytes }
    },
  }
}

/**
 * W7 owns session restore (review round 1): after a `session` item comes back, push `sessionsChanged` so
 * the sidebar shows it again. W4's delete puts the session folder with `kind: 'session'`.
 */
export const registerSessionRestore = (
  trash: Pick<TrashStore, 'onRestore'>,
  sessionsChanged: () => void,
): void => {
  trash.onRestore('session', async () => {
    sessionsChanged()
  })
}
