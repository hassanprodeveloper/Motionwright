import { useState } from 'react'
import type { LibraryView } from '@shared/library'
import { audioRows, searchAudio, sortAudio } from './library-audio-view'
import type { BrowseSort } from './library-browse'

/** Search and sort state over a library's own rows. */
export function useAudioBrowse(view: Pick<LibraryView, 'entries'>) {
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<BrowseSort>('newest')
  const rows = audioRows(view.entries)
  return {
    query,
    setQuery,
    sort,
    setSort,
    total: rows.length,
    shown: sortAudio(searchAudio(rows, query), sort),
    clear: () => setQuery(''),
  }
}
