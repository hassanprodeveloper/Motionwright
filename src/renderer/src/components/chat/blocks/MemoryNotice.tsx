import { useState, type ReactNode } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { ChatBlock } from '@shared/chat-blocks'
import { invoke } from '../../../lib/ipc'
import { errorMessage } from '../../../lib/screen-state'

type Notice = Extract<ChatBlock, { type: 'notice' }>

/**
 * A memory change in the chat (spec 055 AC-8): "Remembered: prefers calm pacing" with Undo. Undo calls
 * `memory:undo`; main then marks the block done, so the button goes away (also after a restart).
 */
export function MemoryNotice({ block }: { block: Notice }): ReactNode {
  const [isBusy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const action = block.action
  const undo = (): void => {
    if (!action) return
    setBusy(true)
    setError(null)
    invoke('memory:undo', { token: action.token })
      .then((r) => {
        if (!r.ok) setError(r.reason)
      })
      .catch((e: unknown) => setError(errorMessage(e)))
      .finally(() => setBusy(false))
  }
  return (
    <Stack direction="horizontal" gap={2} vAlign="center">
      <Text type="supporting">{block.text}</Text>
      {action && !block.done && (
        <Button label={action.label} variant="ghost" size="sm" isDisabled={isBusy} onClick={undo} />
      )}
      {error && <Text type="supporting">{error}</Text>}
    </Stack>
  )
}
