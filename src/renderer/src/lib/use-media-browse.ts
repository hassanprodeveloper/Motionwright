import { useState } from 'react'
import type { MediaEntry } from '@shared/media-library'
import { filterMedia, mediaTypesWithItems, searchMedia, sortMedia } from './library-browse'
import type { BrowseSort, MediaType } from './library-browse'

/** Search, sort and type filter state over the Reference media entries. */
export function useMediaBrowse(entries: readonly MediaEntry[]) {
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<BrowseSort>('newest')
  const [type, setType] = useState<MediaType | 'all'>('all')
  return {
    query,
    setQuery,
    sort,
    setSort,
    type,
    setType,
    types: mediaTypesWithItems(entries),
    shown: sortMedia(searchMedia(filterMedia(entries, type), query), sort),
    clear: () => {
      setQuery('')
      setType('all')
    },
  }
}
