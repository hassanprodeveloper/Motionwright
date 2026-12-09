import type { LibraryEntry } from '@shared/library'
import { byName } from './library-browse'
import type { BrowseSort } from './library-browse'

/** One line of the Voices or Music list: an entry the user added (the old preset voices are gone, spec 038). */
export type AudioRow = {
  id: string
  name: string
  seconds: number
  createdAt: string
  entry: LibraryEntry
}

export const audioRows = (entries: readonly LibraryEntry[]): AudioRow[] =>
  entries.map((e) => ({
    id: e.id,
    name: e.name,
    seconds: e.seconds,
    createdAt: e.createdAt,
    entry: e,
  }))

/** Rows whose name contains the query (case does not matter). */
export function searchAudio(rows: readonly AudioRow[], query: string): AudioRow[] {
  const q = query.trim().toLowerCase()
  return q ? rows.filter((r) => r.name.toLowerCase().includes(q)) : [...rows]
}

/** A sorted copy. */
export function sortAudio(rows: readonly AudioRow[], sort: BrowseSort): AudioRow[] {
  const by: Record<BrowseSort, (a: AudioRow, b: AudioRow) => number> = {
    newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
    oldest: (a, b) => a.createdAt.localeCompare(b.createdAt),
    az: (a, b) => byName(a.name, b.name),
    za: (a, b) => byName(b.name, a.name),
  }
  return [...rows].sort(by[sort])
}
