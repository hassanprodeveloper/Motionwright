import { useState } from 'react'
import { Heading } from '@astryxdesign/core/Heading'
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl'
import { Stack } from '@astryxdesign/core/Stack'
import type { LibraryName } from '@shared/library'
import { libraryTitle } from '../lib/library-view'
import { useLibrary } from '../lib/use-library'
import { LibraryList } from './LibraryList'

const LIBRARIES: readonly LibraryName[] = ['voices', 'music']

/** The voices and music libraries as a page. The slide-over shows the same content. */
export function LibraryPage({ initial = 'voices' }: { initial?: LibraryName }) {
  const [library, setLibrary] = useState<LibraryName>(initial)
  const data = useLibrary(library)
  return (
    <Stack gap={4}>
      <Heading level={1}>Library</Heading>
      <SegmentedControl
        label="Library"
        value={library}
        onChange={(v) => setLibrary(v === 'music' ? 'music' : 'voices')}
      >
        {LIBRARIES.map((l) => (
          <SegmentedControlItem key={l} value={l} label={libraryTitle(l)} />
        ))}
      </SegmentedControl>
      <LibraryList key={library} library={library} data={data} />
    </Stack>
  )
}
