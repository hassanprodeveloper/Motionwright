// Adapted from Orca src/renderer/src/components/settings/voice/VoiceMicrophoneTestPanel.tsx (MIT, © 2026 Lovecast Inc.).
import type { ReactNode } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import type { MicrophoneTestHeard as Heard } from '../../../lib/voice-settings/use-recording-heard'
import { CleanupTry } from './CleanupTry'
import { MicrophoneTestHeard } from './MicrophoneTestHeard'
import { microphoneAccessErrorMessage } from '../../../lib/voice-settings/microphone-error'
import {
  MICROPHONE_TEST_MAX_SECONDS,
  clock,
  type MicrophoneTestPhase,
} from '../../../lib/voice-settings/microphone-test-state'

type Props = {
  phase: MicrophoneTestPhase
  /** 0..1, the live input level while recording. */
  level: number
  /** What the ready speech model heard; null when none is ready. */
  heard: Heard | null
  /** The ready model's label, for the heard lines. */
  modelLabel: string
  onStop: () => void
  onSkip: () => void
  onPlayAgain: () => void
  onTestAgain: () => void
}

function LevelMeter({ level }: { level: number }): ReactNode {
  return (
    <div
      role="meter"
      aria-label="Input level"
      aria-valuemin={0}
      aria-valuemax={1}
      aria-valuenow={level}
      style={{
        flex: 1,
        height: 'var(--spacing-1-5)',
        minWidth: '6rem',
        borderRadius: 'var(--radius-full)',
        background: 'var(--color-border-subtle)',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          width: `${Math.round(level * 100)}%`,
          height: '100%',
          background: 'var(--color-accent)',
        }}
      />
    </div>
  )
}

/** The microphone test's recording, playback and result lines. */
export function VoiceMicrophoneTestPanel(props: Props): ReactNode {
  const { phase, level, heard, modelLabel, onStop, onSkip, onPlayAgain, onTestAgain } = props
  if (phase.kind === 'idle' || phase.kind === 'starting') return null
  let body: ReactNode
  if (phase.kind === 'failed') {
    body = (
      <div role="alert" style={{ color: 'var(--color-text-error)' }}>
        <Text type="supporting" color="inherit">
          {microphoneAccessErrorMessage(phase.error)}
        </Text>
      </div>
    )
  } else if (phase.kind === 'recording') {
    body = (
      <>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-3)' }}>
          <Text type="supporting">
            Recording {clock(phase.seconds)} of {clock(MICROPHONE_TEST_MAX_SECONDS)}
          </Text>
          <LevelMeter level={level} />
          <Button label="Stop" size="sm" onClick={onStop} />
        </div>
        <Text type="supporting" color="secondary">
          Say a sentence the way you normally dictate.
        </Text>
      </>
    )
  } else if (phase.kind === 'playing') {
    body = (
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-3)' }}>
        <Text type="supporting">Playing back {clock(phase.seconds)}</Text>
        <LevelMeter level={phase.total > 0 ? phase.seconds / phase.total : 0} />
        <Button label="Skip" size="sm" variant="ghost" onClick={onSkip} />
      </div>
    )
  } else {
    body = (
      <div
        style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-3)', flexWrap: 'wrap' }}
      >
        <Text type="supporting" weight="semibold">
          {phase.heardSpeech
            ? 'Level looks good'
            : 'Very quiet. Check the microphone or move closer.'}
        </Text>
        <Button label="Play again" size="sm" variant="ghost" onClick={onPlayAgain} />
        <Button label="Test again" size="sm" onClick={onTestAgain} />
      </div>
    )
  }
  return (
    <Card padding={3} variant="muted">
      <VStack gap={2}>
        {body}
        {(phase.kind === 'playing' || phase.kind === 'done') && (
          <MicrophoneTestHeard heard={heard} modelLabel={modelLabel} />
        )}
        {phase.kind === 'done' && heard?.kind === 'heard' && heard.text && (
          <CleanupTry key={heard.text} initialText={heard.text} />
        )}
      </VStack>
    </Card>
  )
}
