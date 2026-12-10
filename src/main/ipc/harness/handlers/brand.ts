import { join } from 'node:path'
import type { Trash } from '../../../harness/ports'
import { kitsDir } from '../../../tools/packs/brand-kit/store'
import type { BrandKitStore } from '../../../tools/packs/brand-kit/store'
import type { HarnessHandlers } from '../register'

export type BrandHandlers = Pick<HarnessHandlers, 'brand:list' | 'brand:get' | 'brand:delete'>

export type BrandHandlerDeps = {
  store: BrandKitStore
  /** `<data>`: the kit file is `kitsDir(dataDir)/<id>.json`. */
  dataDir: string
  /** W7's Trash (lead decision): delete moves the kit file there, so it can be restored. */
  trash: Pick<Trash, 'put'>
}

/**
 * The brand viewer page (spec 051, W5); W4's `register.ts` composes it.
 * list → store.list(); get → store.get(id) ?? null; delete → unknown id: { deleted: false }; else
 * trash.put(<kit file>, { kind: 'brand-kit', title: kit.name }) → { deleted: true }. Restoring from the Trash
 * puts the file back; W5 registers `trash.onRestore('brand-kit', …)` in Phase 2 (nothing else to rebuild).
 */
export function brandHandlers({ store, dataDir, trash }: BrandHandlerDeps): BrandHandlers {
  return {
    'brand:list': () => store.list(),
    'brand:get': async ({ id }) => (await store.get(id)) ?? null,
    'brand:delete': async ({ id }) => {
      const kit = await store.get(id)
      if (!kit) return { deleted: false }
      await trash.put(join(kitsDir(dataDir), `${kit.id}.json`), {
        kind: 'brand-kit',
        title: kit.name,
      })
      return { deleted: true }
    },
  }
}
