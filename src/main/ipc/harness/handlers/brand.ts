import type { BrandKitStore } from '../../../tools/packs/brand-kit/store'
import { notImplemented } from '../../../harness/not-implemented'
import type { HarnessHandlers } from '../register'

export type BrandHandlers = Pick<HarnessHandlers, 'brand:list' | 'brand:get' | 'brand:delete'>

/**
 * The brand viewer page (spec 051, W5); W4's `register.ts` composes it.
 * list → store.list(); get → store.get(id) ?? null; delete → { deleted: await store.remove(id) }.
 */
export const brandHandlers: (store: BrandKitStore) => BrandHandlers = () =>
  notImplemented('brandHandlers')
