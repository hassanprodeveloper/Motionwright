import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import type { MessageBlock } from '@shared/blocks'
import { choiceSummary } from '../../lib/chat-view'
import { CardShell, SummaryCard } from './CardShell'

type Choices = Extract<MessageBlock, { type: 'choices' }>
type Props = { block: Choices; onChoose: (selected: string[]) => void }

/** A question with buttons; once answered it shrinks to the chosen labels. */
export function ChoicesBlock({ block, onChoose }: Props) {
  const [picked, setPicked] = useState<string[]>([])
  if (block.superseded)
    return (
      <SummaryCard
        eyebrow="Question"
        title={block.prompt}
        status={{ label: 'Answered in chat', variant: 'info' }}
        rows={[]}
      />
    )
  if (block.selected !== undefined)
    return (
      <SummaryCard
        eyebrow="Question"
        title={block.prompt}
        status={{ label: 'Answered', variant: 'success' }}
        rows={[{ label: 'You chose', value: choiceSummary(block) || 'Nothing' }]}
      />
    )
  const toggle = (id: string) => {
    if (!block.allowMultiple) return onChoose([id])
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]))
  }
  return (
    <CardShell
      eyebrow={block.allowMultiple ? 'Pick any' : 'Pick one'}
      title={block.prompt}
      status={{ label: 'Waiting for you', variant: 'warning' }}
      actions={
        <>
          {block.options.map((o) => (
            <Button
              key={o.id}
              label={o.label}
              variant={picked.includes(o.id) ? 'primary' : 'secondary'}
              onClick={() => toggle(o.id)}
            />
          ))}
          {block.allowMultiple && (
            <Button
              label="Continue"
              variant="primary"
              isDisabled={picked.length === 0}
              onClick={() => onChoose(picked)}
            />
          )}
        </>
      }
    />
  )
}
