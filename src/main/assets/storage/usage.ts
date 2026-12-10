import type { StorageCategory, StorageUsage } from '@shared/assets/storage'
import { todo } from '../pending'

/**
 * What a path is counted as. `segments` are relative to the user-data folder (`<userData>`), for example
 * `['data', 'sessions', sid, 'outputs', oid, 'v2', 'a.png']`. `currentOf` gives an output's current
 * version id; that version is `outputs`, the others `history`. Rules:
 * `tools/<id>/…` modules (not `tools/state.json`, not `tools/_downloads`) · `data/library/…` library ·
 * `data/trash/…` trash · `data/sessions/<sid>/attachments/…` attachments ·
 * `data/sessions/<sid>/outputs/<oid>/v<n>/…` outputs or history · `…/output.json` and other session files
 * sessions · everything else other.
 */
export const classify = (
  segments: readonly string[],
  currentOf: (sessionId: string, outputId: string) => string | undefined,
): StorageCategory => todo('classify', segments, currentOf)

export type UsageDeps = {
  /** The user-data folder: holds `data/` and `tools/`. */
  root: string
  /** Titles shown in the tree; an unknown id shows as itself. */
  sessionTitles: Map<string, string>
  /** Output titles and current versions by `<sessionId>/<outputId>`. */
  outputs: Map<string, { title: string; current: string }>
}

/**
 * Walks `data/` and `tools/` once (symlinks not followed, each inode counted once) and returns bytes by
 * category, per module and per session → output → version. Unreadable folders add to `unreadable`.
 */
export const computeUsage = (deps: UsageDeps): Promise<Omit<StorageUsage, 'freeBytes'>> =>
  todo('computeUsage', deps)
