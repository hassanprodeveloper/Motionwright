import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { VideoVoiceStatus } from '@shared/voiceover'
import { itemLabel } from '../lib/voiceover-view'
import type { ItemState } from '../lib/voiceover-view'

type Props = {
  video: VideoVoiceStatus
  state: ItemState
  isBusy: boolean
  onRun: () => void
}

const variant = (s: ItemState) =>
  s.kind === 'done' ? 'green' : s.kind === 'failed' ? 'red' : ('neutral' as const)

/** One video of the re-voice list: its state, and Re-voice or Retry. A video that is skipped says why. */
export function VoiceoverRow({ video, state, isBusy, onRun }: Props) {
  const shown: ItemState = video.eligible
    ? state
    : { kind: 'skipped', reason: video.reason ?? 'Not eligible.' }
  const canRun = video.eligible && !isBusy && state.kind !== 'running' && state.kind !== 'done'
  return (
    <Stack direction="horizontal" gap={3}>
      <Stack gap={1}>
        <Text weight="semibold">{video.title}</Text>
        <Text type="supporting">{itemLabel(shown)}</Text>
      </Stack>
      <Badge
        label={shown.kind === 'idle' ? (video.stage ?? 'ready') : shown.kind}
        variant={variant(shown)}
      />
      {canRun && (
        <Button
          label={state.kind === 'failed' ? 'Retry' : 'Re-voice'}
          size="sm"
          onClick={onRun}
          aria-label={`${state.kind === 'failed' ? 'Retry' : 'Re-voice'} ${video.title}`}
        />
      )}
    </Stack>
  )
}
