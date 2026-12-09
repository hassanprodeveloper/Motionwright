import { Text } from '@astryxdesign/core/Text'
import type { MessageBlock } from '@shared/blocks'
import { stepMillis } from '../lib/activity-view'
import { formatElapsed } from '../lib/turn-view'
import { useNow } from '../lib/use-now'

const HOUR = 3_600_000

/** How long a step took, ticking each second while it runs. Nothing when no start time is known. */
export function StepTime({ block }: { block: MessageBlock }) {
  const isRunning =
    (block.type === 'tool-call' && block.state === 'running') ||
    (block.type === 'thinking' && block.streaming === true)
  const ms = stepMillis(block, useNow(isRunning ? 1000 : HOUR))
  return ms === undefined ? null : (
    <Text type="supporting" size="sm">
      {formatElapsed(ms)}
    </Text>
  )
}
