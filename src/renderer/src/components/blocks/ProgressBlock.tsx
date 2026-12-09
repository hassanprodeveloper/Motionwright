import { Button } from '@astryxdesign/core/Button'
import { ProgressBar } from '@astryxdesign/core/ProgressBar'
import { Text } from '@astryxdesign/core/Text'
import type { MessageBlock } from '@shared/blocks'
import { progressView } from '../../lib/build-view'
import { CardShell } from './CardShell'

type Props = {
  block: Extract<MessageBlock, { type: 'progress' }>
  onCancel: () => void
  onRetry: () => void
}

const BADGE = {
  done: { label: 'Done', variant: 'success' },
  failed: { label: 'Failed', variant: 'error' },
  cancelled: { label: 'Cancelled', variant: 'neutral' },
  interrupted: { label: 'Interrupted', variant: 'warning' },
  queued: { label: 'Queued', variant: 'neutral' },
  retrying: { label: 'Retrying', variant: 'warning' },
  running: { label: 'Rendering', variant: 'info' },
} as const

/** A render in progress: bar and detail, Cancel while it runs, Retry when it stopped. */
export function ProgressBlock({ block, onCancel, onRetry }: Props) {
  const view = progressView(block)
  const isOver = block.state !== 'running' && block.state !== 'queued' && block.state !== 'retrying'
  return (
    <CardShell
      eyebrow="Render"
      title={view.title}
      status={BADGE[block.state]}
      actions={
        view.canCancel || view.canRetry ? (
          <>
            {view.canCancel && <Button label="Cancel" onClick={onCancel} />}
            {view.canRetry && <Button label="Retry" variant="primary" onClick={onRetry} />}
          </>
        ) : undefined
      }
    >
      <Text type="supporting">{view.detail}</Text>
      {(!isOver || block.state === 'done') && (
        <ProgressBar
          label={view.title}
          isLabelHidden
          value={view.percent ?? 0}
          isIndeterminate={view.isIndeterminate}
          variant={block.state === 'done' ? 'success' : 'accent'}
          hasValueLabel={view.percent !== undefined}
        />
      )}
    </CardShell>
  )
}
