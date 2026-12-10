import type { ReactNode } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Divider } from '@astryxdesign/core/Divider'
import { Stack } from '@astryxdesign/core/Stack'
import { StatusDot } from '@astryxdesign/core/StatusDot'
import type { HealthNote } from '../../lib/nav-view'
import { defaultQueue } from './default-queue'

type Props = {
  /** Passed to W3's `QueueButton({ onOpenSession })` (spec 049): a job row opens its chat. */
  onOpenSession: (sessionId: string) => void
  health: HealthNote
  onOpenSetup: () => void
  /** Replaces the default `<QueueButton onOpenSession={…} />` (tests pass a stand-in). */
  queue?: ReactNode
}

/**
 * AC-42: a bar under the shell: W3's QueueButton (button + its QueueSheet) on the left, the
 * module-health StatusDot + label (opens Setup) on the right.
 */
export function BottomBar({ onOpenSession, health, onOpenSetup, queue }: Props): ReactNode {
  return (
    <div>
      <Divider />
      <Stack direction="horizontal" justify="between" align="center" padding={1.5}>
        {queue ?? defaultQueue(onOpenSession)}
        <Stack direction="horizontal" gap={1.5} align="center">
          <StatusDot variant={health.status} label={health.label} />
          <Button label={health.label} size="sm" variant="ghost" onClick={onOpenSetup} />
        </Stack>
      </Stack>
    </div>
  )
}
