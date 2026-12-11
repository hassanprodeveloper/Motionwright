import { mkdir, readdir, rm } from 'node:fs/promises'
import { join } from 'node:path'
import type { Output } from '@shared/outputs'
import type { OutputStore } from '../harness/ports'
import type { TrashStore } from '../assets/trash/store'
import { createKeyedLock } from '../assets/lock'
import { insideFolder, outputDir } from './paths'
import * as file from './output-file'
import { adoptOutput, rollbackOutput } from './versions'

export type OutputStoreDeps = {
  /** The app data folder, `<userData>/data`. */
  dataDir: string
  now: () => Date
  newId: () => string
  trash: Pick<TrashStore, 'put' | 'putMany'>
}

/**
 * The kernel `OutputStore` plus what the Gallery and collections need. Everything is plain files:
 * `<data>/sessions/<sid>/outputs/<oid>/output.json` and one `v<n>/` folder per version (ADR 0023).
 */
export type OutputFiles = OutputStore & {
  /** The output folder; for main only, never sent to the renderer. */
  folder: (sessionId: string, outputId: string) => string
  rename: (sessionId: string, outputId: string, title: string) => Promise<Output>
  setCollections: (sessionId: string, outputId: string, collectionIds: string[]) => Promise<Output>
  /** Moves the whole output folder to the trash; returns the trash id. */
  remove: (sessionId: string, outputId: string) => Promise<string>
  /** After a `versions` trash item came back: re-reads the `v<n>/` folders and makes the highest current. */
  adoptVersions: (sessionId: string, outputId: string) => Promise<Output>
}

/**
 * Writes go to `output.json.tmp` then rename, so a crash never leaves half a file. `list` skips
 * unreadable or invalid `output.json` files instead of failing. Version numbers never repeat: `create`
 * sets `lastVersion: 1`, `addVersion` writes `v<lastVersion + 1>` and raises it, and rollback (or emptying
 * the trash afterwards) never lowers it (after a rollback from v3 to v1 and an emptied trash, next is v4).
 */
export function createOutputStore(deps: OutputStoreDeps): OutputFiles {
  const folder = (sid: string, oid: string): string => outputDir(deps.dataDir, sid, oid)
  const lock = createKeyedLock()
  const stamp = (): string => deps.now().toISOString()

  const load = async (sid: string, oid: string): Promise<Output> => {
    const found = await file.readOutput(folder(sid, oid))
    if (!found) throw new Error('This output does not exist.')
    return found
  }
  /** Read, change and save one output under its lock. */
  const change = (sid: string, oid: string, fn: (o: Output) => Promise<Output>): Promise<Output> =>
    lock(`${sid}/${oid}`, async () =>
      file.writeOutput(folder(sid, oid), await fn(await load(sid, oid))),
    )

  const listSession = async (sid: string): Promise<Output[]> => {
    const root = join(deps.dataDir, 'sessions', sid, 'outputs')
    const ids = await readdir(root).catch((): string[] => [])
    const all = await Promise.all(ids.map((id) => file.readOutput(join(root, id))))
    return all.filter((o): o is Output => o !== undefined)
  }

  return {
    create: async (input) => {
      const id = deps.newId()
      const dir = folder(input.sessionId, id)
      await mkdir(dir, { recursive: true })
      try {
        const files = await file.copyVersion(dir, 'v1', input.files)
        const now = stamp()
        return await file.writeOutput(dir, {
          id,
          sessionId: input.sessionId,
          kind: input.kind,
          title: input.title.trim(),
          ...(input.destination ? { destination: input.destination } : {}),
          createdAt: now,
          updatedAt: now,
          current: 'v1',
          lastVersion: 1,
          versions: [{ ...input.meta, id: 'v1', createdAt: now, files }],
          collectionIds: [],
        })
      } catch (error) {
        await rm(dir, { recursive: true, force: true })
        throw error
      }
    },
    addVersion: (ref, files, meta) =>
      change(ref.sessionId, ref.outputId, async (o) => {
        const n = o.lastVersion + 1
        const id = `v${String(n)}`
        const copied = await file.copyVersion(folder(o.sessionId, o.id), id, files)
        const now = stamp()
        const version = { ...meta, id, createdAt: now, files: copied }
        return {
          ...o,
          current: id,
          lastVersion: n,
          updatedAt: now,
          versions: [...o.versions, version],
        }
      }),
    get: (sid, oid) => file.readOutput(folder(sid, oid)),
    list: async (sid) => {
      const sids = sid
        ? [sid]
        : await readdir(join(deps.dataDir, 'sessions')).catch((): string[] => [])
      const all = (await Promise.all(sids.map(listSession))).flat()
      return all.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    },
    rollback: (sid, oid, to) =>
      change(sid, oid, (o) => rollbackOutput(folder(sid, oid), o, to, deps.trash, stamp())),
    absolutePath: (sid, oid, relative) => insideFolder(folder(sid, oid), relative),
    folder,
    rename: (sid, oid, title) => change(sid, oid, async (o) => ({ ...o, title: title.trim() })),
    setCollections: (sid, oid, ids) =>
      change(sid, oid, async (o) => ({ ...o, collectionIds: [...new Set(ids)] })),
    remove: async (sid, oid) => {
      const o = await load(sid, oid)
      return deps.trash.put(folder(sid, oid), { kind: 'output', title: o.title })
    },
    adoptVersions: (sid, oid) =>
      change(sid, oid, (o) => adoptOutput(folder(sid, oid), o, deps.now())),
  }
}
