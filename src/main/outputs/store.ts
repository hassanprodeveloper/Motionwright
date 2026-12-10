import type { Output } from '@shared/outputs'
import type { OutputStore } from '../harness/ports'
import type { TrashStore } from '../assets/trash/store'
import { todo } from '../assets/pending'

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
  return {
    create: (input) => todo('OutputStore.create', deps, input),
    addVersion: (ref, files, meta) => todo('OutputStore.addVersion', ref, files, meta),
    get: (sessionId, outputId) => todo('OutputStore.get', sessionId, outputId),
    list: (sessionId) => todo('OutputStore.list', sessionId),
    rollback: (sessionId, outputId, to) => todo('OutputStore.rollback', sessionId, outputId, to),
    absolutePath: (sessionId, outputId, relative) =>
      todo('OutputStore.absolutePath', sessionId, outputId, relative),
    folder: (sessionId, outputId) => todo('OutputStore.folder', sessionId, outputId),
    rename: (sessionId, outputId, title) => todo('OutputStore.rename', sessionId, outputId, title),
    setCollections: (sessionId, outputId, ids) =>
      todo('OutputStore.setCollections', sessionId, outputId, ids),
    remove: (sessionId, outputId) => todo('OutputStore.remove', sessionId, outputId),
    adoptVersions: (sessionId, outputId) => todo('OutputStore.adoptVersions', sessionId, outputId),
  }
}
