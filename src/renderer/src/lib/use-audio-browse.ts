import { useState } from 'react'
import type { LibraryView } from '@shared/library'
import { audioKinds, audioRows, filterAudio, searchAudio, sortAudio } from './library-audio-view'
import type { AudioKind } from './library-audio-view'
import type { BrowseSort } from './library-browse'

/** Search, sort and kind filter state over a library's preset and own rows. */
export function useAudioBrowse(view: Pick<LibraryView, 'entries' | 'presets'>) {
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<BrowseSort>('newest')
  const [kind, setKind] = useState<AudioKind | 'all'>('all')
  const rows = audioRows(view.presets, view.entries)
  return {
    query,
    setQuery,
    sort,
    setSort,
    kind,
    setKind,
    total: rows.length,
    kinds: audioKinds(rows),
    shown: sortAudio(searchAudio(filterAudio(rows, kind), query), sort),
    clear: () => {
      setQuery('')
      setKind('all')
    },
  }
}
