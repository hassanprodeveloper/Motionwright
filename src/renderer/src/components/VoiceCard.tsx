import type { ComponentType, SVGProps } from 'react'
import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { Icon } from '@astryxdesign/core/Icon'
import { IconButton } from '@astryxdesign/core/IconButton'
import { Section } from '@astryxdesign/core/Section'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { Tooltip } from '@astryxdesign/core/Tooltip'
import type { VoiceSample } from '@shared/voice-samples'
import type { VoiceProblem } from '../lib/voice-player'

type Props = {
  sample: VoiceSample
  /** False before the voice pack is installed: the card still shows, Play is disabled. */
  canPlay: boolean
  isPlaying?: boolean
  /** Why the last play on this card failed, if it did. */
  problem?: VoiceProblem['kind']
  isSelected?: boolean
  onPlay: () => void
  onStop: () => void
  /** Present in the picker: adds a Choose button. The Library page leaves it out. */
  onSelect?: () => void
}

const glyph =
  (d: string): ComponentType<SVGProps<SVGSVGElement>> =>
  (props) => (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d={d} />
    </svg>
  )
const PlayGlyph = glyph('M8 5.5v13l11-6.5z')
const PauseGlyph = glyph('M7 5h4v14H7zM13 5h4v14h-4z')

const GENDER_LABEL = { M: 'Male', F: 'Female' } as const
const PROBLEM_TEXT = {
  unavailable: 'This sample is missing from the voice pack.',
  error: 'Could not play this sample.',
} as const

/** One catalogue voice: facts and a Play or Pause button. Shared by the Library and the picker (spec 038). */
export function VoiceCard({
  sample,
  canPlay,
  isPlaying,
  problem,
  isSelected,
  onPlay,
  onStop,
  onSelect,
}: Props) {
  const verb = isPlaying ? 'Pause' : 'Play'
  return (
    <Card padding={0} variant={isSelected ? 'orange' : 'default'}>
      <Section variant="transparent" padding={4}>
        <Stack gap={3}>
          <Stack direction="horizontal" gap={2} vAlign="start" hAlign="between">
            <Stack gap={1}>
              <Heading level={3} maxLines={1}>
                {sample.name}
              </Heading>
              <Stack direction="horizontal" gap={2} vAlign="center" wrap="wrap">
                <Badge label={GENDER_LABEL[sample.gender]} variant="neutral" />
                <Text type="supporting" size="sm">
                  {sample.pitch}
                </Text>
              </Stack>
            </Stack>
            <Tooltip content="Voice pack not installed" isEnabled={!canPlay}>
              <span>
                <IconButton
                  label={`${verb} ${sample.name} sample`}
                  icon={<Icon icon={isPlaying ? PauseGlyph : PlayGlyph} />}
                  variant={isPlaying ? 'primary' : 'secondary'}
                  isDisabled={!canPlay}
                  onClick={isPlaying ? onStop : onPlay}
                />
              </span>
            </Tooltip>
          </Stack>
          <Text size="sm">{sample.style}</Text>
          <Text type="supporting" size="sm">
            {sample.useCase}
          </Text>
          {problem && (
            <Text type="supporting" size="sm" role="alert">
              {PROBLEM_TEXT[problem]}
            </Text>
          )}
          {onSelect && (
            <Button
              label={isSelected ? 'Chosen' : 'Choose'}
              aria-label={`Choose ${sample.name}`}
              aria-pressed={isSelected}
              size="sm"
              variant={isSelected ? 'primary' : 'secondary'}
              onClick={onSelect}
            />
          )}
        </Stack>
      </Section>
    </Card>
  )
}
