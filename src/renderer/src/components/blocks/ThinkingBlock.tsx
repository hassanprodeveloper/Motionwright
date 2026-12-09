import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Icon } from '@astryxdesign/core/Icon'
import { Spinner } from '@astryxdesign/core/Spinner'
import { Text } from '@astryxdesign/core/Text'
import type { StreamBlock } from '@shared/blocks-stream'
import { thinkingSummary } from '../../lib/stream-view'
import { StepTime } from '../StepTime'

type Block = Extract<StreamBlock, { type: 'thinking' }>

/** The model's reasoning: open and streaming while it thinks, one line once done; the user can toggle either way. */
export function ThinkingBlock({ block }: { block: Block }) {
  const [userOpen, setUserOpen] = useState<boolean | undefined>(undefined)
  const isOpen = userOpen ?? !block.isDone
  return (
    <div style={{ display: 'grid', gap: 'var(--spacing-1)', minWidth: 0 }}>
      <div>
        <Button
          variant="ghost"
          size="sm"
          label={block.isDone ? 'Thought' : 'Thinking…'}
          aria-expanded={isOpen}
          icon={<Icon icon={isOpen ? 'chevronDown' : 'chevronRight'} />}
          onClick={() => setUserOpen(!isOpen)}
        />
        {!block.isDone && <Spinner size="sm" aria-label="Thinking" />} <StepTime block={block} />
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
          <Text type="supporting">{block.text || '…'}</Text>
        </div>
      )}
    </div>
  )
}
