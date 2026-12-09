import { useState } from 'react'
import { Stack } from '@astryxdesign/core/Stack'
import { useOpenSetup } from '../lib/open-setup'
import { screenState } from '../lib/screen-state'
import { useOwnVoices } from '../lib/use-own-voices'
import { useVoices } from '../lib/use-voices'
import {
  buildVoicesView,
  describeVoiceSetting,
  pickerAvailability,
  ownIdOf,
  sampleIdOf,
} from '../lib/voices-view'
import type { VoicesFilter } from '../lib/voices-view'
import { AppModal } from './AppModal'
import { DataState } from './states/DataState'
import { EmptyState } from './states/EmptyState'
import { OwnVoiceCards } from './OwnVoiceCards'
import { VoiceGrid } from './VoiceGrid'
import { VoiceSampleTrigger } from './VoiceSampleTrigger'
import { VoicesToolbar } from './VoicesToolbar'

const NO_FILTER: VoicesFilter = { query: '', gender: undefined, useCase: undefined }

type Props = {
  /** The current voice setting; a `sample:<id>` value shows as chosen. */
  value: string
  /** Called with `sample:<id>` when the user chooses a card. */
  onSelect: (setting: string) => void
  /** The voice that was chosen before is gone (an old preset): the trigger offers a replacement. */
  isUnavailable?: boolean
}

/** Choose one of the sample voices with search, filters and a play button on every card (spec 038). */
export function VoiceSamplePicker({ value, onSelect, isUnavailable }: Props) {
  const voices = useVoices()
  const own = useOwnVoices(voices)
  const openSetup = useOpenSetup()
  const [isOpen, setIsOpen] = useState(false)
  const [filter, setFilter] = useState<VoicesFilter>(NO_FILTER)
  const view = buildVoicesView(voices.data, filter)
  const selectedId = sampleIdOf(value)
  const ownId = ownIdOf(value)
  return (
    <>
      <VoiceSampleTrigger
        availability={pickerAvailability(voices.data)}
        selectedLabel={
          selectedId || ownId ? describeVoiceSetting(value, voices.data.uploads) : undefined
        }
        isUnavailable={isUnavailable}
        onOpen={() => setIsOpen(true)}
        onOpenSetup={openSetup}
      />
      <AppModal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title="Choose a voice"
        width="min(56rem, 94vw)"
      >
        <Stack gap={4}>
          <OwnVoiceCards
            uploads={own.uploads}
            selectedId={ownId}
            previewUrl={own.previewUrl}
            onSelect={(id) => {
              onSelect(`own:${id}`)
              setIsOpen(false)
            }}
          />
          <VoicesToolbar filter={filter} onChange={setFilter} />
          <DataState
            state={screenState({
              isLoaded: voices.isLoaded,
              error: voices.error,
              count: voices.data.samples.length,
            })}
            error={voices.error}
            onRetry={() => void voices.retry()}
            empty={{ title: 'No voices found', isCompact: true }}
          >
            {view.empty ? (
              <EmptyState
                title="No results found"
                description="No voice fits this search and filter."
                isCompact
              />
            ) : (
              <VoiceGrid
                cards={view.cards}
                {...(selectedId ? { selectedId } : {})}
                onSelect={(id) => {
                  onSelect(`sample:${id}`)
                  setIsOpen(false)
                }}
              />
            )}
          </DataState>
        </Stack>
      </AppModal>
    </>
  )
}
