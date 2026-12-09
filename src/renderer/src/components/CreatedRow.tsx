import { Badge } from '@astryxdesign/core/Badge'
import { Icon } from '@astryxdesign/core/Icon'
import { Text } from '@astryxdesign/core/Text'
import type { MessageBlock } from '@shared/blocks'
import { createdLine } from '../lib/context-line'

type Result = Extract<MessageBlock, { type: 'result' }>

/** The compact "what this turn made" row, like a changed-files card: "Created v2 · draft · 1080×1920". */
export function CreatedRow({ block }: { block: Result }) {
  return (
    <div className="mw-created">
      <Icon icon="check" color="success" />
      <Text weight="semibold">{createdLine(block)}</Text>
      {block.removed && <Badge label="Rolled back" variant="neutral" />}
      {block.decision && (
        <Badge
          label={block.decision === 'approved' ? 'Approved' : 'Changes requested'}
          variant={block.decision === 'approved' ? 'success' : 'warning'}
        />
      )}
    </div>
  )
}
