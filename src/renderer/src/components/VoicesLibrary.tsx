import { useState } from 'react'
import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { Stack } from '@astryxdesign/core/Stack'
import { buildVoicesView } from '../lib/voices-view'
import type { VoicesFilter } from '../lib/voices-view'
import { screenState } from '../lib/screen-state'
import { useVoices } from '../lib/use-voices'
import { DataState } from './states/DataState'
import { EmptyState } from './states/EmptyState'
import { VoiceGrid } from './VoiceGrid'
import { VoicesToolbar } from './VoicesToolbar'

const NO_FILTER: VoicesFilter = { query: '', gender: undefined, useCase: undefined }
// Setup's pack download and import arrive in task A4b, which passes the real handler.
const noop = () => undefined

/** The sample voices as playable cards with search and filters (spec 038). */
export function VoicesLibrary({ onInstallPack = noop }: { onInstallPack?: () => void }) {
  const voices = useVoices()
  const [filter, setFilter] = useState<VoicesFilter>(NO_FILTER)
  const view = buildVoicesView(voices.data, filter)
  const total = voices.data.samples.length
  return (
    <Stack gap={4}>
      {voices.isLoaded && view.packMissing && (
        <Banner
          status="info"
          title="Voice pack not installed"
          description="You can read about every voice here. Install the voice pack to play the samples."
          endContent={<Button label="Install voice pack" onClick={onInstallPack} />}
        />
      )}
      <VoicesToolbar filter={filter} onChange={setFilter} />
      <DataState
        state={screenState({ isLoaded: voices.isLoaded, error: voices.error, count: total })}
        error={voices.error}
        onRetry={() => void voices.retry()}
        empty={{ title: 'No voices found', isCompact: true }}
      >
        {view.empty ? (
          <EmptyState
            title="No results found"
            description="No voice fits this search and filter."
            actions={
              <Button label="Clear search and filters" onClick={() => setFilter(NO_FILTER)} />
            }
            isCompact
          />
        ) : (
          <VoiceGrid cards={view.cards} />
        )}
      </DataState>
    </Stack>
  )
}
