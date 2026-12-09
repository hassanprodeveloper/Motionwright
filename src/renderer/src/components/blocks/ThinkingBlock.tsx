import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Icon } from '@astryxdesign/core/Icon'
import { Spinner } from '@astryxdesign/core/Spinner'
import { Text } from '@astryxdesign/core/Text'
import type { MessageBlock } from '@shared/blocks'
import { thinkingSummary } from '../../lib/stream-view'
import { StepTime } from '../StepTime'

type Block = Extract<MessageBlock, { type: 'thinking' }>

/** The model may hide its thinking: then it is a plain "Thinking" row with nothing to open. */
function PlainRow({ block }: { block: Block }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)' }}>
      <Text type="supporting">{block.streaming ? 'Thinking…' : 'Thought'}</Text>
      {block.streaming && <Spinner size="sm" aria-label="Thinking" />}
      <StepTime block={block} />
    </div>
  )
}

/** The model's reasoning: open and streaming while it thinks, one line once done; the user can toggle either way. */
export function ThinkingBlock({ block }: { block: Block }) {
  const [userOpen, setUserOpen] = useState<boolean | undefined>(undefined)
  const isOpen = userOpen ?? block.streaming === true
  if (block.text.trim() === '') return <PlainRow block={block} />
  return (
    <div style={{ display: 'grid', gap: 'var(--spacing-1)', minWidth: 0 }}>
      <div>
        <Button
          variant="ghost"
          size="sm"
          label={block.streaming ? 'Thinking…' : 'Thought'}
          aria-expanded={isOpen}
          icon={<Icon icon={isOpen ? 'chevronDown' : 'chevronRight'} />}
          onClick={() => setUserOpen(!isOpen)}
        />
        {block.streaming && <Spinner size="sm" aria-label="Thinking" />} <StepTime block={block} />
        {!isOpen && <Text type="supporting"> {thinkingSummary(block.text)}</Text>}
      </div>
      {isOpen && (
        <div
          style={{
            whiteSpace: 'pre-wrap',
            overflowWrap: 'anywhere',
            maxHeight: '16rem',
            overflowY: 'auto',
            paddingInlineStart: 'var(--spacing-4)',
            borderInlineStart: '2px solid var(--color-border)',
          }}
        >
          <Text type="supporting">{block.text}</Text>
        </div>
      )}
    </div>
  )
}
