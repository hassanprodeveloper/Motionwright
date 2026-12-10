import type { ElementKind } from '@shared/elements'
import type { ElementSearchInput, ElementView, ImportBatch } from '@shared/assets/library'
import type { OutputRef, VersionId } from '@shared/outputs'
import type { OutputStore } from '../harness/ports'
import { todo } from '../assets/pending'
import type { PackVoices } from './pack-voices'
import type { Probe } from './rules'
import type { ElementStore } from './store'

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

export function createElementService(deps: ElementServiceDeps): ElementService {
  return {
    list: (kind) => todo('ElementService.list', deps, kind),
    search: (input) => todo('ElementService.search', input),
    import: (kind) => todo('ElementService.import', kind),
    add: (kind, name, data) => todo('ElementService.add', kind, name, data),
    rename: (id, name) => todo('ElementService.rename', id, name),
    setTags: (id, tags) => todo('ElementService.setTags', id, tags),
    usage: (id) => todo('ElementService.usage', id),
    delete: (id) => todo('ElementService.delete', id),
    pinOutput: (ref, kind, versionId, name) =>
      todo('ElementService.pinOutput', ref, kind, versionId, name),
  }
}
