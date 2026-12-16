import type { ReactNode } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { ChatBlock } from '@shared/chat-blocks'

type Props = {
  block: Extract<ChatBlock, { type: 'problem' }>
  /** Asks the agent to fix it (sends a message). */
  onFix?: () => void
  /** Queues the failed job again (`jobs:retry`). */
  onRetry?: () => void
}

/** Spec 062 S4: what failed, the plain detail, and what the user can do about it right here. */
export function ProblemCard({ block, onFix, onRetry }: Props): ReactNode {
  return (
    <Card variant="red">
      <Stack gap={2}>
        <Text weight="semibold">{block.title}</Text>
        <Text>{block.detail}</Text>
        <Stack direction="horizontal" gap={2}>
          {onFix && <Button label="Ask the agent to fix it" onClick={onFix} />}
          {block.canRetry && block.jobId && onRetry && (
            <Button label="Retry" variant="secondary" onClick={onRetry} />
          )}
        </Stack>
      </Stack>
    </Card>
  )
}
