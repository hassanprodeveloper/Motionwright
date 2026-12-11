import type { ReactNode } from 'react'
import { Button } from '@astryxdesign/core/Button'
import type { ChatBlock } from '@shared/chat-blocks'
import { NoticeRow } from '../NoticeRow'

type Props = {
  block: Extract<ChatBlock, { type: 'notice' }>
  /** Called with the notice's single-use token when the user cancels a wait. */
  onCancelWait?: (token: string) => void
}

/** A harness line (spec 054): "Waiting for the internet", "Paused"; a wait has a Cancel button until it is over. */
export function NoticeLine({ block, onCancelWait }: Props): ReactNode {
  const action = block.action
  const canCancel = action?.kind === 'cancel-wait' && !block.done && onCancelWait !== undefined
  return (
    <NoticeRow text={block.text}>
      {canCancel && action && (
        <Button
          label={action.label}
          variant="ghost"
          size="sm"
          onClick={() => onCancelWait(action.token)}
        />
      )}
    </NoticeRow>
  )
}
