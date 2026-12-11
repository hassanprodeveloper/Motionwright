import type { ReactNode } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Stack } from '@astryxdesign/core/Stack'
import type { SessionStatus } from '@shared/sessions'

type Props = {
  status: SessionStatus
  onPause: () => void
  onContinue: () => void
}

/**
 * The chat header's Pause / Continue button (spec 054 AC-23): "Continue" while paused, "Pause" while the
 * agent works or waits to carry on, nothing otherwise.
 */
export function PauseButton({ status, onPause, onContinue }: Props): ReactNode {
  if (status !== 'paused' && status !== 'working') return null
  return (
    <Stack direction="horizontal" justify="end" data-testid="chat-header">
      {status === 'paused' ? (
        <Button label="Continue" variant="secondary" size="sm" onClick={onContinue} />
      ) : (
        <Button label="Pause" variant="ghost" size="sm" onClick={onPause} />
      )}
    </Stack>
  )
}
