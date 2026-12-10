import { join } from 'node:path'
import type { BrandKit, BrandKitDraft, BrandKitPatch, BrandKitSummary } from '@shared/brand-kit'
import type { BrandVoice } from '@shared/brand-voice'
import type { Output } from '@shared/outputs'
import { notImplemented } from '../../../harness/not-implemented'
import type { OutputStore } from '../../../harness/ports'

/**
 * Brand kits live in `<data>/kits/<id>.json` (lead decision): shared across sessions, outside the ADR 0023
 * legacy wipe. Each create/update also adds a version (`kit.json`) to a `brand-kit` output in the session;
 * rolling that output back restores the kit file from that version (`restoreKit`).
 */
export const kitsDir = (dataDir: string): string => join(dataDir, 'kits')

export type BrandKitStore = {
  /** New id, version 1, timestamps now. Throws when MAX_BRAND_KITS kits exist. */
  create: (draft: BrandKitDraft, meta?: { sourceSessionId?: string }) => Promise<BrandKit>
  /** Merges the patch (null removes logo/voice), version + 1, updatedAt now; undefined when the kit is gone. */
  update: (id: string, patch: BrandKitPatch) => Promise<BrandKit | undefined>
  get: (id: string) => Promise<BrandKit | undefined>
  /** Newest update first. Files that fail BrandKit.parse are skipped, never thrown. */
  list: () => Promise<BrandKitSummary[]>
  /** True when a file was removed. */
  remove: (id: string) => Promise<boolean>
  /** Writes a kit back (rollback) with version = max(saved, given) + 1; recreates a deleted kit. */
  restore: (kit: BrandKit) => Promise<BrandKit>
}

export type StoreDeps = { now?: () => Date; newId?: () => string }

/** File store over `kitsDir(dataDir)`; writes are atomic (temp file + rename). */
export const createBrandKitStore: (dataDir: string, deps?: StoreDeps) => BrandKitStore = () =>
  notImplemented('createBrandKitStore')

/**
 * Rollback hook for W7's OutputService (lead decision): after an output of kind `brand-kit` is rolled back,
 * read the now-current version's `kit.json` (via `outputs.absolutePath`), and write it to
 * `<data>/kits/<id>.json` with `version = max(saved, snapshot) + 1` and updatedAt now (history only grows).
 * Not a brand-kit output, or no kit.json → throws a plain error.
 */
export const restoreKit: (
  dataDir: string,
  outputs: Pick<OutputStore, 'absolutePath'>,
) => (output: Output) => Promise<void> = () => notImplemented('restoreKit')

/**
 * Adapter for W1's bearings: the kit text (`kitText`) for `state.brandKitId`, or undefined when the kit is
 * gone (the bearings then say no kit is applied).
 */
export const brandSummary: (
  dataDir: string,
) => (brandKitId: string) => Promise<string | undefined> = () => notImplemented('brandSummary')

/** Adapter for W6's audio tools: the kit's default narrator, or undefined when the kit is gone or has none. */
export const brandVoice: (
  dataDir: string,
) => (brandKitId: string) => Promise<BrandVoice | undefined> = () => notImplemented('brandVoice')

/** Swatch for a summary: palette hexes in role order primary, secondary, accent, background, text, at most 5. */
export const kitSummary: (kit: BrandKit) => BrandKitSummary = () => notImplemented('kitSummary')

/** Compact text the agent reads (brand_get, bearings): name, version, palette roles, fonts, tone, voice, rules. */
export const kitText: (kit: BrandKit) => string = () => notImplemented('kitText')
