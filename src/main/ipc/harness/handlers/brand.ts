import type { Trash } from '../../../harness/ports'
import type { BrandKitStore } from '../../../tools/packs/brand-kit/store'
import { notImplemented } from '../../../harness/not-implemented'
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
export const brandHandlers: (deps: BrandHandlerDeps) => BrandHandlers = () =>
  notImplemented('brandHandlers')
