import { useContext, useState, type ReactNode } from 'react'
import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { ChatBlock } from '@shared/chat-blocks'
import { OUTSIDE_LINE, confirmView } from '../../../lib/chat/confirm-view'
import { invoke } from '../../../lib/ipc'
import { ChatSessionContext } from '../../../lib/chat/session-context'

type Props = { block: Extract<ChatBlock, { type: 'confirm' }> }

/**
 * The agent asks before a sensitive app action (spec 056). Do it / Cancel go to `app:confirm` with the
 * card's one-time token; the saved block then shows the result.
 */
export function ConfirmCard({ block }: Props): ReactNode {
  const sessionId = useContext(ChatSessionContext)
  const [busy, setBusy] = useState(false)
  const view = confirmView(block)
  const answer = (decision: 'approve' | 'cancel'): void => {
    if (!sessionId) return
    setBusy(true)
    void invoke('app:confirm', { sessionId, blockId: block.id, token: block.token, decision })
      .catch(() => undefined)
      .finally(() => setBusy(false))
  }
  return (
    <Card variant={view.pending ? 'orange' : 'default'}>
      <Stack gap={2}>
        <Text weight="semibold">{block.title}</Text>
        <Text>{block.description}</Text>
        {view.outside && <Text type="supporting">{OUTSIDE_LINE}</Text>}
        {view.pending ? (
          <Stack direction="horizontal" gap={1.5}>
            <Button
              label="Do it"
              variant="primary"
              size="sm"
              isDisabled={busy || !sessionId}
              onClick={() => answer('approve')}
            />
            <Button
              label="Cancel"
              size="sm"
              isDisabled={busy || !sessionId}
              onClick={() => answer('cancel')}
            />
          </Stack>
        ) : (
          <Stack direction="horizontal" gap={1.5} align="center">
            {view.badge && <Badge label={view.badge.label} variant={view.badge.tone} />}
            {view.result && <Text type="supporting">{view.result}</Text>}
          </Stack>
        )}
      </Stack>
    </Card>
  )
}
