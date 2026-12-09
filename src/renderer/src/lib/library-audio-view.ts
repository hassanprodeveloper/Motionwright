import type { LibraryEntry, VoicePreset } from '@shared/library'
import { byName } from './library-browse'
import type { BrowseSort } from './library-browse'

export type AudioKind = 'preset' | 'mine'

/** One line of the Voices or Music list: a preset voice or an entry the user added. */
export type AudioRow = {
  id: string
  name: string
  kind: AudioKind
  /** Presets only. */
  language?: string
  license?: string
  /** Own entries only. */
  seconds?: number
  createdAt?: string
  entry?: LibraryEntry
}

export const AUDIO_KIND_LABELS: Record<AudioKind, string> = { preset: 'Presets', mine: 'Yours' }

export const audioRows = (
  presets: readonly VoicePreset[],
  entries: readonly LibraryEntry[],
): AudioRow[] => [
  ...presets.map((p): AudioRow => ({
    id: p.id,
    name: p.label,
    kind: 'preset',
    language: p.language,
    license: p.license,
  })),
  ...entries.map((e): AudioRow => ({
    id: e.id,
    name: e.name,
    kind: 'mine',
    seconds: e.seconds,
    createdAt: e.createdAt,
    entry: e,
  })),
]

/** Rows whose name, language, licence or kind label contain the query (case does not matter). */
export function searchAudio(rows: readonly AudioRow[], query: string): AudioRow[] {
  const q = query.trim().toLowerCase()
  if (!q) return [...rows]
  return rows.filter((r) =>
    [r.name, r.language ?? '', r.license ?? '', AUDIO_KIND_LABELS[r.kind]].some((t) =>
      t.toLowerCase().includes(q),
    ),
  )
}

/** A sorted copy. Presets have no date: they count as the oldest, so they come last when newest first. */
export function sortAudio(rows: readonly AudioRow[], sort: BrowseSort): AudioRow[] {
  const at = (r: AudioRow): string => r.createdAt ?? ''
  const by: Record<BrowseSort, (a: AudioRow, b: AudioRow) => number> = {
    newest: (a, b) => at(b).localeCompare(at(a)),
    oldest: (a, b) => at(a).localeCompare(at(b)),
    az: (a, b) => byName(a.name, b.name),
    za: (a, b) => byName(b.name, a.name),
  }
  return [...rows].sort(by[sort])
}

export const filterAudio = (rows: readonly AudioRow[], kind: AudioKind | 'all'): AudioRow[] =>
  kind === 'all' ? [...rows] : rows.filter((r) => r.kind === kind)

/** The kinds to offer as filters: none unless the list has both. */
export function audioKinds(rows: readonly AudioRow[]): AudioKind[] {
  const kinds: AudioKind[] = ['preset', 'mine']
  return kinds.every((k) => rows.some((r) => r.kind === k)) ? kinds : []
}
