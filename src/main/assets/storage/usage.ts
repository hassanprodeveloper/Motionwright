import { join } from 'node:path'
import { StorageCategory } from '@shared/assets/storage'
import type { SessionUsage, StorageUsage } from '@shared/assets/storage'
import { realFs } from './fs'
import { walk } from './walk'

const isVersion = (name: string | undefined): name is string => !!name && /^v[1-9]\d*$/.test(name)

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
): StorageCategory => {
  const [top, area, sid, sub, oid, version] = segments
  if (top === 'tools') return segments.length > 2 && area !== '_downloads' ? 'modules' : 'other'
  if (top !== 'data') return 'other'
  if (area === 'library') return 'library'
  // Only what an item holds counts as trash (the size the Storage page frees); `trash.json` is other.
  if (area === 'trash') return sub === 'content' ? 'trash' : 'other'
  if (area !== 'sessions' || !sid || segments.length < 4) return 'other'
  if (sub === 'attachments') return 'attachments'
  if (sub === 'outputs' && oid && isVersion(version) && segments.length > 6)
    return currentOf(sid, oid) === version ? 'outputs' : 'history'
  return 'sessions'
}

export type UsageDeps = {
  /** The user-data folder: holds `data/` and `tools/`. */
  root: string
  /** Titles shown in the tree; an unknown id shows as itself. */
  sessionTitles: Map<string, string>
  /** Output titles and current versions by `<sessionId>/<outputId>`. */
  outputs: Map<string, { title: string; current: string }>
}

type OutputRow = { current: number; history: number; versions: Map<string, number> }
type SessionRow = { own: number; outputs: Map<string, OutputRow> }

/**
 * Walks `data/` and `tools/` once (symlinks not followed, each inode counted once) and returns bytes by
 * category, per module and per session → output → version. Unreadable folders add to `unreadable`.
 */
export const computeUsage = async (deps: UsageDeps): Promise<Omit<StorageUsage, 'freeBytes'>> => {
  const currentOf = (sid: string, oid: string): string | undefined =>
    deps.outputs.get(`${sid}/${oid}`)?.current
  const categories = Object.fromEntries(StorageCategory.options.map((c) => [c, 0])) as Record<
    StorageCategory,
    number
  >
  const modules = new Map<string, number>()
  const sessions = new Map<string, SessionRow>()
  const onFile = (segments: string[], size: number): void => {
    const category = classify(segments, currentOf)
    categories[category] += size
    if (category === 'modules' && segments[1])
      modules.set(segments[1], (modules.get(segments[1]) ?? 0) + size)
    const [, area, sid, , oid, version] = segments
    if (area !== 'sessions' || !sid) return
    const row = sessions.get(sid) ?? { own: 0, outputs: new Map<string, OutputRow>() }
    sessions.set(sid, row)
    if ((category === 'outputs' || category === 'history') && oid && version) {
      const out = row.outputs.get(oid) ?? { current: 0, history: 0, versions: new Map() }
      out[category === 'outputs' ? 'current' : 'history'] += size
      out.versions.set(version, (out.versions.get(version) ?? 0) + size)
      row.outputs.set(oid, out)
    } else if (category === 'sessions' || category === 'attachments') row.own += size
  }
  const seen = new Set<string>()
  const results = await Promise.all(
    ['data', 'tools'].map((top) =>
      walk(realFs, join(deps.root, top), (segs, size) => onFile([top, ...segs], size), seen),
    ),
  )
  const tree: SessionUsage[] = [...sessions].map(([sid, row]) => ({
    id: sid,
    title: deps.sessionTitles.get(sid) ?? sid,
    own: row.own,
    outputs: [...row.outputs].map(([oid, out]) => ({
      id: oid,
      title: deps.outputs.get(`${sid}/${oid}`)?.title ?? oid,
      current: out.current,
      history: out.history,
      versions: [...out.versions].map(([id, bytes]) => ({
        id,
        bytes,
        isCurrent: id === currentOf(sid, oid),
      })),
    })),
  }))
  return {
    categories,
    modules: [...modules].map(([id, bytes]) => ({ id, bytes })),
    sessions: tree,
    unreadable: results.reduce((n, r) => n + r.unreadable, 0),
  }
}
