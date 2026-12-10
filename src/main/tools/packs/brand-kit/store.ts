import { join } from 'node:path'
import type { BrandKit, BrandKitDraft, BrandKitPatch, BrandKitSummary } from '@shared/brand-kit'
import { notImplemented } from '../../../harness/not-implemented'

/**
 * Brand kits live in `<data>/kits/<id>.json` (lead decision): shared across sessions, outside the ADR 0023
 * legacy wipe. Each create/update also adds a version (`kit.json`) to a `brand-kit` output in the session;
 * rolling that output back restores the kit file from that version (`restoreKitFromOutput`).
 */
export const kitsDir = (dataDir: string): string => join(dataDir, 'kits')

export type BrandKitStore = {
  /** New id, version 1, timestamps now. Throws when MAX_BRAND_KITS kits exist. */
  create: (draft: BrandKitDraft, meta?: { sourceSessionId?: string }) => Promise<BrandKit>
  /** Merges the patch (null removes logo/voiceId), version + 1, updatedAt now; undefined when the kit is gone. */
  update: (id: string, patch: BrandKitPatch) => Promise<BrandKit | undefined>
  get: (id: string) => Promise<BrandKit | undefined>
  /** Newest update first. Files that fail BrandKit.parse are skipped, never thrown. */
  list: () => Promise<BrandKitSummary[]>
  /** True when a file was removed. */
  remove: (id: string) => Promise<boolean>
  /** Writes a saved kit back as is (rollback); recreates a deleted kit. Validates with BrandKit. */
  restore: (kit: BrandKit) => Promise<BrandKit>
}

export type StoreDeps = { now?: () => Date; newId?: () => string }

/** File store over `kitsDir(dataDir)`; writes are atomic (temp file + rename). */
export const createBrandKitStore: (dataDir: string, deps?: StoreDeps) => BrandKitStore = () =>
  notImplemented('createBrandKitStore')

/**
 * Called by W7's OutputStore after rolling back an output of kind `brand-kit`: reads `kit.json` of the version
 * that is now current (absolute path) and restores it. Invalid file → throws a plain error.
 */
export const restoreKitFromOutput: (
  dataDir: string,
  kitJsonFile: string,
) => Promise<BrandKit> = () => notImplemented('restoreKitFromOutput')

/** Swatch for a summary: palette hexes in role order primary, secondary, accent, background, text, at most 5. */
export const kitSummary: (kit: BrandKit) => BrandKitSummary = () => notImplemented('kitSummary')

/** Compact text the agent reads (brand_get, bearings): name, version, palette roles, fonts, tone, voice, rules. */
export const kitText: (kit: BrandKit) => string = () => notImplemented('kitText')
