// Adapted from Orca src/renderer/src/components/settings/voice/VoiceMicrophoneTestPanel.tsx (MIT, © 2026 Lovecast Inc.).
import type { ReactNode } from 'react'
import { Text } from '@astryxdesign/core/Text'
import type { MicrophoneTestHeard as Heard } from '../../../lib/voice-settings/use-recording-heard'

/** What the speech model made of the test recording. */
export function MicrophoneTestHeard({
  heard,
  modelLabel,
}: {
  heard: Heard | null
  modelLabel: string
}): ReactNode {
  if (!heard) return null
  if (heard.kind === 'listening') {
    return (
      <Text type="supporting" color="secondary">
        {modelLabel} is listening too…
      </Text>
    )
  }
  if (heard.kind === 'failed') {
    return (
      <Text type="supporting" color="secondary">
        {modelLabel} couldn’t transcribe the recording.
      </Text>
    )
  }
  return (
    <div>
      <Text type="supporting" color="secondary">
        {modelLabel} heard
      </Text>
      <Text type="supporting">{heard.text || 'No words. Try speaking louder.'}</Text>
    </div>
  )
}
