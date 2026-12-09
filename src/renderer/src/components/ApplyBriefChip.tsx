import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { applyMessage, briefStatus } from '../lib/brief-view'
import { invoke } from '../lib/ipc'
import { useBriefCheck } from '../lib/use-brief-check'

type Props = {
  generationId: string
  /** The text in the message box; this chip only shows when it is a design brief. */
  draft: string
  isBusy: boolean
  /** Called with a short chat message once the brief is applied; the brief text itself stays out of it. */
  onApplied: (message: string) => void
}

/** "Apply as design brief" for a brief pasted into the chat message box (spec 014). */
export function ApplyBriefChip({ generationId, draft, isBusy, onApplied }: Props) {
  const check = useBriefCheck(draft)
  const [error, setError] = useState('')
  const status = briefStatus(draft, check)

  const apply = async () => {
    try {
      const r = await invoke('brief:apply', { id: generationId, markdown: draft })
      setError('')
      onApplied(applyMessage(check?.name ?? 'pasted brief', r.notices))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not apply the brief.')
    }
  }

  return (
    <Stack direction="horizontal" gap={2}>
      <Button
        label="Apply as design brief"
        variant="primary"
        size="sm"
        isDisabled={isBusy || check?.ok !== true}
        onClick={() => void apply()}
      />
      <Text type="supporting">{error || status?.message || 'Checking the brief…'}</Text>
    </Stack>
  )
}
