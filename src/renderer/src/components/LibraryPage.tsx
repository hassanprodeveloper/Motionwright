import { useState } from 'react'
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import type { LibraryName } from '@shared/library'
import { libraryTitle } from '../lib/library-view'
import { useLibrary } from '../lib/use-library'
import { useMedia } from '../lib/use-media'
import { MediaLibrary } from './MediaLibrary'
import { VoicesLibrary } from './VoicesLibrary'
import { LibraryList } from './LibraryList'
import { PageHeader } from './PageHeader'

type Tab = LibraryName | 'media'
const TABS: readonly Tab[] = ['voices', 'music', 'media']
const titleOf = (t: Tab): string => (t === 'media' ? 'Reference media' : libraryTitle(t))

/** The voices and music libraries as a page. The slide-over shows the same content. */
export function LibraryPage({
  initial = 'voices',
  onInstallPack,
}: {
  initial?: Tab
  /** Where the pack is installed (the Setup page). */
  onInstallPack?: () => void
}) {
  const [tab, setTab] = useState<Tab>(initial)
  const library: LibraryName = tab === 'media' ? 'voices' : tab
  const data = useLibrary(library)
  const media = useMedia()
  return (
    <Stack gap={4}>
      <PageHeader title="Library" />
      <SegmentedControl
        label="Library"
        value={tab}
        onChange={(v) => setTab(v === 'music' || v === 'media' ? v : 'voices')}
      >
        {TABS.map((t) => (
          <SegmentedControlItem key={t} value={t} label={titleOf(t)} />
        ))}
      </SegmentedControl>
      {tab === 'media' ? (
        <MediaLibrary data={media} />
      ) : (
        <>
          {library === 'voices' && (
            <>
              <VoicesLibrary onInstallPack={onInstallPack} />
              <Heading level={2}>Your recordings</Heading>
            </>
          )}
          <LibraryList key={library} library={library} data={data} />
        </>
      )}
    </Stack>
  )
}
