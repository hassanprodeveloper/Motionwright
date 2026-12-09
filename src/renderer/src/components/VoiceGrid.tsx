import { Grid } from '@astryxdesign/core/Grid'
import type { VoiceCardView } from '../lib/voices-view'
import { useVoicePlayback } from '../lib/use-voice-playback'
import { VoiceCard } from './VoiceCard'

type Props = {
  cards: readonly VoiceCardView[]
  selectedId?: string
  /** Picker mode: adds a Choose button to each card. */
  onSelect?: (id: string) => void
}

/** Voice cards in the `library` template's grid; only one sample plays at a time. */
export function VoiceGrid({ cards, selectedId, onSelect }: Props) {
  const playback = useVoicePlayback()
  return (
    <div role="list" aria-label="Voices">
      <Grid columns={{ minWidth: 240, repeat: 'fill' }} gap={4}>
        {cards.map(({ sample, canPlay }) => (
          <div key={sample.id} role="listitem" style={{ minWidth: 0 }}>
            <VoiceCard
              sample={sample}
              canPlay={canPlay}
              isPlaying={playback.playingId === sample.id}
              problem={playback.problem?.id === sample.id ? playback.problem.kind : undefined}
              isSelected={selectedId === sample.id}
              onPlay={() => void playback.play(sample.id)}
              onStop={playback.stop}
              onSelect={onSelect && (() => onSelect(sample.id))}
            />
          </div>
        ))}
      </Grid>
    </div>
  )
}
