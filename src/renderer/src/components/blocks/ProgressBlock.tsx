import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { ProgressBar } from '@astryxdesign/core/ProgressBar'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { MessageBlock } from '@shared/blocks'
import { progressView } from '../../lib/build-view'

type Props = {
  block: Extract<MessageBlock, { type: 'progress' }>
  onCancel: () => void
  onRetry: () => void
}

export function ProgressBlock({ block, onCancel, onRetry }: Props) {
  const view = progressView(block)
  const isOver = block.state !== 'running' && block.state !== 'queued' && block.state !== 'retrying'
  return (
    <Card>
      <Stack gap={2}>
        <Text weight="medium">{view.title}</Text>
        <Text type="supporting">{view.detail}</Text>
        {!isOver || block.state === 'done' ? (
          <ProgressBar
            label={view.title}
            value={view.percent ?? 0}
            isIndeterminate={view.isIndeterminate}
            variant={block.state === 'done' ? 'success' : 'accent'}
            hasValueLabel={view.percent !== undefined}
          />
        ) : null}
        <Stack direction="horizontal" gap={2}>
          {view.canCancel && <Button label="Cancel" onClick={onCancel} />}
          {view.canRetry && <Button label="Retry" variant="primary" onClick={onRetry} />}
        </Stack>
      </Stack>
    </Card>
  )
}
