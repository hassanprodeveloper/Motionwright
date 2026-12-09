import { Text } from '@astryxdesign/core/Text'
import type { ChatBlock } from '@shared/blocks-stream'
import { stepElapsed } from '../lib/activity-view'
import { useNow } from '../lib/use-now'

const HOUR = 3_600_000

/** How long a step took, ticking each second while it runs. Nothing when no start time is known. */
export function StepTime({ block }: { block: ChatBlock }) {
  const isRunning =
    (block.type === 'tool' && block.state === 'running') ||
    (block.type === 'thinking' && !block.isDone)
  const text = stepElapsed(block, useNow(isRunning ? 1000 : HOUR))
  return text ? (
    <Text type="supporting" size="sm">
      {text}
    </Text>
  ) : null
}
