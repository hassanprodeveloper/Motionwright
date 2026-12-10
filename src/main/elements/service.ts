import { rm } from 'node:fs/promises'
import { basename } from 'node:path'
import type { Element, ElementKind } from '@shared/elements'
import type { ElementSearchInput, ElementView, ImportBatch } from '@shared/assets/library'
import { searchElements } from '@shared/assets/element-search'
import type { OutputRef, VersionId } from '@shared/outputs'
import type { OutputStore } from '../harness/ports'
import { checkPin, importFile } from './importer'
import type { ImportOne } from './importer'
import { PACK_ID_PREFIX } from './pack-voices'
import type { PackVoices } from './pack-voices'
import type { Probe } from './rules'
import type { ElementStore } from './store'
import { batchOf, packViewOf, viewOf } from './views'

export type ElementServiceDeps = {
  store: ElementStore
  /** Read-only `voice` elements from the installed voice pack; listed and searched with the library. */
  packs: PackVoices
  outputs: Pick<OutputStore, 'get' | 'absolutePath'>
  /** Native open dialog for this kind (several files); empty when cancelled. */
  pickFiles: (kind: ElementKind) => Promise<string[]>
  probe: Probe
  /** Element id → number of sent messages that mention it (W4 reads chat.ndjson); absent = 0. */
  mentionCounts: () => Promise<Map<string, number>>
  /** Writes dropped bytes to a temp file main owns, so add and import share one path. */
  writeTemp: (name: string, data: Uint8Array) => Promise<string>
  /** Pushes `elements:changed`. */
  changed: (kind?: ElementKind) => void
}

/** The element library behind the `elements:*` channels (PRD R7, spec 053). */
export type ElementService = {
  /** Library elements plus pack voices (for `voice` or all kinds). Rename, tags and delete refuse pack ones. */
  list: (kind?: ElementKind) => Promise<ElementView[]>
  search: (input: ElementSearchInput) => Promise<ElementView[]>
  /** Every picked file is checked (`checkImport`); refusals come back in `rejected`. */
  import: (kind: ElementKind) => Promise<ImportBatch>
  add: (kind: ElementKind, name: string, data: Uint8Array) => Promise<ImportBatch>
  rename: (id: string, name: string) => Promise<ElementView>
  setTags: (id: string, tags: string[]) => Promise<ElementView>
  usage: (id: string) => Promise<{ count: number }>
  delete: (id: string) => Promise<{ trashId: string }>
  /**
   * Copies the main file of a version (current when absent) into the library with source `output`.
   * Allowed: image → image|logo, logo → logo|image, audio → voice|music, video → video. A pdf or brand kit,
   * or a kind that does not fit, is refused with a plain reason. Name defaults to the output title.
   */
  pinOutput: (
    ref: OutputRef,
    kind: ElementKind,
    versionId?: VersionId,
    name?: string,
  ) => Promise<ElementView>
}

const PACK_REFUSED = 'Voices from the voice pack cannot be renamed, tagged or deleted.'
const isPack = (id: string): boolean => id.startsWith(PACK_ID_PREFIX)

export function createElementService(deps: ElementServiceDeps): ElementService {
  const { store, packs } = deps
  const view = (e: Element): Promise<ElementView> => viewOf(store, e)
  const list = async (kind?: ElementKind): Promise<ElementView[]> => {
    const own = await Promise.all((await store.list(kind)).map(view))
    const withPacks = !kind || kind === 'voice'
    const pack = withPacks
      ? await Promise.all((await packs.list()).map((e) => packViewOf(packs, e)))
      : []
    return [...own, ...pack]
  }
  const finish = async (kind: ElementKind, results: ImportOne[]): Promise<ImportBatch> => {
    const batch = await batchOf(store, results)
    if (batch.added.length) deps.changed(kind)
    return batch
  }
  const own = (id: string): void => {
    if (isPack(id)) throw new Error(PACK_REFUSED)
  }

  return {
    list,
    search: async (input) =>
      searchElements(await list(), input.query, {
        ...(input.kinds ? { kinds: input.kinds } : {}),
        ...(input.limit ? { limit: input.limit } : {}),
      }),
    import: async (kind) => {
      const results: ImportOne[] = []
      for (const path of await deps.pickFiles(kind))
        results.push(await importFile({ store, probe: deps.probe }, kind, path))
      return finish(kind, results)
    },
    add: async (kind, name, data) => {
      const path = await deps.writeTemp(basename(name), data)
      try {
        return await finish(kind, [
          await importFile({ store, probe: deps.probe }, kind, path, name),
        ])
      } finally {
        await rm(path, { force: true })
      }
    },
    rename: async (id, name) => {
      own(id)
      const e = await store.rename(id, name)
      deps.changed(e.kind)
      return view(e)
    },
    setTags: async (id, tags) => {
      own(id)
      const e = await store.setTags(id, tags)
      deps.changed(e.kind)
      return view(e)
    },
    usage: async (id) => ({ count: (await deps.mentionCounts()).get(id) ?? 0 }),
    delete: async (id) => {
      own(id)
      const trashId = await store.remove(id)
      deps.changed()
      return { trashId }
    },
    pinOutput: async (ref, kind, versionId, name) => {
      const o = await deps.outputs.get(ref.sessionId, ref.outputId)
      if (!o) throw new Error('This output does not exist.')
      checkPin(o.kind, kind)
      const version = o.versions.find((v) => v.id === (versionId ?? o.current))
      const main = version?.files[0]
      if (!version || !main) throw new Error(`Version ${versionId ?? o.current} does not exist.`)
      const e = await store.add({
        kind,
        name: (name ?? o.title).slice(0, 60),
        from: deps.outputs.absolutePath(o.sessionId, o.id, main),
        source: 'output',
        ...(version.seconds ? { seconds: version.seconds } : {}),
      })
      deps.changed(kind)
      return view(e)
    },
  }
}
