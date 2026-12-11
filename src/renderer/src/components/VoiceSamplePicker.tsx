import { useState } from 'react'
import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { Stack } from '@astryxdesign/core/Stack'
import { isRemovedPresetVoice, VOICE_NO_LONGER_AVAILABLE } from '@shared/removed-voice'
import { ownVoiceId, ownVoiceRef } from '@shared/voices'
import { useOpenSetup } from '../lib/open-setup'
import { screenState } from '../lib/screen-state'
import { useOwnVoices } from '../lib/use-own-voices'
import { useVoices } from '../lib/use-voices'
import {
  buildVoicesView,
  describeVoiceSetting,
  pickerAvailability,
  sampleIdOf,
} from '../lib/voices-view'
import type { VoicesFilter } from '../lib/voices-view'
import { AppModal } from './AppModal'
import { OwnVoiceCards } from './OwnVoiceCards'
import { DataState } from './states/DataState'
import { EmptyState } from './states/EmptyState'
import { VoiceGrid } from './VoiceGrid'
import { VoiceSampleTrigger } from './VoiceSampleTrigger'
import { VoicesToolbar } from './VoicesToolbar'

const NO_FILTER: VoicesFilter = { query: '', gender: undefined, useCase: undefined }

type Props = {
  /** The current voice: `pack-<id>` (a sample), `own-<id>` (the user's voice) or empty for no voiceover. */
  value: string
  /** Called with the chosen voice reference, or '' for "No voiceover". */
  onSelect: (voice: string) => void
}

/**
 * Choose a voice: the user's own voices, then the samples with search and filters, every card with play and pause
 * (one plays at a time), and "No voiceover". A voice that was a removed preset shows "Voice no longer available"
 * with a button that opens this list (spec 058 AC-1, AC-4).
 */
export function VoiceSamplePicker({ value, onSelect }: Props) {
  const voices = useVoices()
  const own = useOwnVoices(voices)
  const openSetup = useOpenSetup()
  const [isOpen, setIsOpen] = useState(false)
  const [filter, setFilter] = useState<VoicesFilter>(NO_FILTER)
  const view = buildVoicesView(voices.data, filter)
  const selectedId = sampleIdOf(value)
  const chosen = (voice: string) => {
    onSelect(voice)
    setIsOpen(false)
  }
  return (
    <>
      {isRemovedPresetVoice(value) && (
        <Banner
          status="warning"
          title={VOICE_NO_LONGER_AVAILABLE}
          description="That preset voice was removed. Choose a sample voice or one of your own."
          endContent={<Button label="Choose a new voice" onClick={() => setIsOpen(true)} />}
        />
      )}
      <VoiceSampleTrigger
        availability={pickerAvailability(voices.data)}
        selectedLabel={value ? describeVoiceSetting(value, voices.data.uploads) : undefined}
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
          <Button label="No voiceover" variant="ghost" onClick={() => chosen('')} />
          <OwnVoiceCards
            uploads={voices.data.uploads}
            selectedId={ownVoiceId(value)}
            previewUrl={own.previewUrl}
            onSelect={(id) => chosen(ownVoiceRef(id))}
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
                onSelect={(id) => chosen(`pack-${id}`)}
              />
            )}
          </DataState>
        </Stack>
      </AppModal>
    </>
  )
}
