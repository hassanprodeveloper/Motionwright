import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextArea } from '@astryxdesign/core/TextArea'
import type { MessageBlock } from '@shared/blocks'
import { decisionLabel } from '../../lib/chat-view'
import { CardShell, SummaryCard } from './CardShell'

type Plan = Extract<MessageBlock, { type: 'plan' }>
type Props = {
  block: Plan
  onDecide: (decision: 'approved' | 'changes-requested', note?: string) => void
}

/** The plan to approve: numbered steps, Approve inline; compact once decided. */
export function PlanBlock({ block, onDecide }: Props) {
  const [note, setNote] = useState('')
  const [isAsking, setAsking] = useState(false)
  if (block.decision)
    return (
      <SummaryCard
        eyebrow="Plan"
        title={block.title}
        status={{
          label: decisionLabel(block.decision),
          variant: block.decision === 'approved' ? 'success' : 'warning',
        }}
        rows={block.steps.map((s, i) => ({ label: String(i + 1), value: s.title }))}
      />
    )
  return (
    <CardShell
      eyebrow="Plan"
      title={block.title}
      status={{ label: 'Needs your OK', variant: 'warning' }}
      actions={
        isAsking ? (
          <>
            <Button
              label="Send changes"
              variant="primary"
              isDisabled={!note.trim()}
              onClick={() => onDecide('changes-requested', note)}
            />
            <Button label="Cancel" variant="ghost" onClick={() => setAsking(false)} />
          </>
        ) : (
          <>
            <Button label="Approve" variant="primary" onClick={() => onDecide('approved')} />
            <Button label="Request changes" onClick={() => setAsking(true)} />
          </>
        )
      }
    >
      <Stack gap={3}>
        <Text>{block.summary}</Text>
        <ol style={{ margin: 0, paddingInlineStart: 'var(--spacing-5)' }}>
          {block.steps.map((s) => (
            <li key={s.title} style={{ marginBlockEnd: 'var(--spacing-2)' }}>
              <Text weight="medium">{s.title}</Text>
              {s.detail && (
                <div>
                  <Text type="supporting">{s.detail}</Text>
                </div>
              )}
            </li>
          ))}
        </ol>
        {isAsking && <TextArea label="What should change?" value={note} onChange={setNote} />}
      </Stack>
    </CardShell>
  )
}
