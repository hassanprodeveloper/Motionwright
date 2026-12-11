import { useState, type ReactNode } from 'react'
import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { Stack } from '@astryxdesign/core/Stack'
import { TextInput } from '@astryxdesign/core/TextInput'

type Decision = 'approved' | 'changes-requested'
type Props = {
  decision?: Decision
  onDecide: (decision: Decision, note?: string) => void
}

/** Approve / Request changes (with an optional note) for plans and outputs; a badge once decided. */
export function DecisionActions({ decision, onDecide }: Props): ReactNode {
  const [asking, setAsking] = useState(false)
  const [note, setNote] = useState('')
  if (decision === 'approved') return <Badge label="Approved" variant="success" />
  if (decision === 'changes-requested') return <Badge label="Changes requested" variant="warning" />
  if (asking)
    return (
      <Stack gap={1.5}>
        <TextInput label="What should change?" value={note} onChange={(v) => setNote(v)} />
        <Stack direction="horizontal" gap={1.5}>
          <Button
            label="Send"
            variant="primary"
            size="sm"
            onClick={() => onDecide('changes-requested', note.trim() || undefined)}
          />
          <Button label="Cancel" variant="ghost" size="sm" onClick={() => setAsking(false)} />
        </Stack>
      </Stack>
    )
  return (
    <Stack direction="horizontal" gap={1.5}>
      <Button label="Approve" variant="primary" size="sm" onClick={() => onDecide('approved')} />
      <Button label="Request changes" size="sm" onClick={() => setAsking(true)} />
    </Stack>
  )
}
