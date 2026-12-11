import { Button } from '@astryxdesign/core/Button'
import { ProgressBar } from '@astryxdesign/core/ProgressBar'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import {
  controlsFor,
  levelOf,
  MAX_SECONDS,
  PASSAGE,
  RECORD_HINT,
  timerView,
  type Phase,
} from '../lib/recording-view'

export type RecorderView = {
  phase: Phase
  seconds: number
  level: number
  problem: string
  playing: boolean
  start: () => void
  stop: () => void
  play: () => void
  discard: () => void
}

type Props = { recorder: RecorderView; quiet: string | undefined }

/** Record, stop, play back and discard a take, with a live timer and level meter (spec 038). */
export function RecordVoicePanel({ recorder: r, quiet }: Props) {
  const can = controlsFor(r.phase)
  const timer = timerView(r.seconds)
  const showTimer = r.phase === 'recording' || r.phase === 'recorded'
  return (
    <Stack gap={3}>
      <Text type="supporting">{RECORD_HINT}</Text>
      <Stack gap={1}>
        {PASSAGE.map((line) => (
          <Text key={line}>{line}</Text>
        ))}
      </Stack>
      {r.phase === 'recording' && (
        <ProgressBar label="Microphone level" value={levelOf(r.level)} max={1} />
      )}
      {showTimer && (
        <Stack gap={1}>
          <ProgressBar
            label={`Recording time ${timer.label}`}
            value={r.seconds}
            max={MAX_SECONDS}
            marks={[
              { value: 10, label: '10 s' },
              { value: 20, label: '20 s' },
            ]}
          />
          <Text size="sm" role="status">
            {timer.label} of 0:30. {r.phase === 'recording' ? timer.hint : ''}
          </Text>
        </Stack>
      )}
      {r.phase === 'requesting' && <Text type="supporting">Waiting for the microphone.</Text>}
      {r.phase === 'error' && (
        <Text role="alert" type="supporting">
          {r.problem}
        </Text>
      )}
      {r.phase === 'recorded' && quiet && (
        <Text role="alert" type="supporting">
          {quiet}
        </Text>
      )}
      <Stack direction="horizontal" gap={2} wrap="wrap">
        {can.record && (
          <Button label={r.phase === 'recorded' ? 'Record again' : 'Record'} onClick={r.start} />
        )}
        {can.stop && <Button label="Stop" isDisabled={!timer.canStop} onClick={r.stop} />}
        {can.play && (
          <Button
            label={r.playing ? 'Playing' : 'Play back'}
            isDisabled={r.playing}
            onClick={r.play}
          />
        )}
        {can.discard && <Button label="Discard" variant="ghost" onClick={r.discard} />}
      </Stack>
    </Stack>
  )
}
