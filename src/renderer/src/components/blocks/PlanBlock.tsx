import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextArea } from '@astryxdesign/core/TextArea'
import type { MessageBlock } from '@shared/blocks'

type Plan = Extract<MessageBlock, { type: 'plan' }>
type Props = {
  block: Plan
  onDecide: (decision: 'approved' | 'changes-requested', note?: string) => void
}

export function PlanBlock({ block, onDecide }: Props) {
  const [note, setNote] = useState('')
  const [isAsking, setAsking] = useState(false)
  return (
    <Card>
      <Stack gap={3}>
        <Heading level={3}>{block.title}</Heading>
        <Text>{block.summary}</Text>
        <ol>
          {block.steps.map((s) => (
            <li key={s.title}>
              <Text>{s.title}</Text>
              {s.detail && <Text type="supporting">{s.detail}</Text>}
            </li>
          ))}
        </ol>
        {block.decision ? (
          <Text type="supporting">
            {block.decision === 'approved' ? 'Approved' : 'Changes requested'}
          </Text>
        ) : isAsking ? (
          <Stack gap={2}>
            <TextArea label="What should change?" value={note} onChange={setNote} />
            <Button
              label="Send"
              variant="primary"
              onClick={() => onDecide('changes-requested', note)}
            />
          </Stack>
        ) : (
          <Stack direction="horizontal" gap={2}>
            <Button label="Approve" variant="primary" onClick={() => onDecide('approved')} />
            <Button label="Request changes" onClick={() => setAsking(true)} />
          </Stack>
        )}
      </Stack>
    </Card>
  )
}
