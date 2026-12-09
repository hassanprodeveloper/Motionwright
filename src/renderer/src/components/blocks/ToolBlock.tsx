import { useState } from 'react'
import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { Icon } from '@astryxdesign/core/Icon'
import { Spinner } from '@astryxdesign/core/Spinner'
import { Text } from '@astryxdesign/core/Text'
import type { MessageBlock } from '@shared/blocks'
import { toolText } from '../../lib/activity-view'
import { StepTime } from '../StepTime'

type Block = Extract<MessageBlock, { type: 'tool-call' }>

const STATE = {
  running: { label: 'Running', variant: 'info' },
  done: { label: 'Done', variant: 'success' },
  failed: { label: 'Failed', variant: 'error' },
} as const

/** A compact live row for one tool call: its label and detail, its state and time; opens to the result. */
export function ToolBlock({ block }: { block: Block }) {
  const [isOpen, setOpen] = useState(false)
  return (
    <div style={{ display: 'grid', gap: 'var(--spacing-1)', minWidth: 0 }}>
      <div
        style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--spacing-2)' }}
      >
        <Button
          variant="ghost"
          size="sm"
          label={toolText(block)}
          isDisabled={!block.result}
          aria-expanded={isOpen}
          icon={<Icon icon={isOpen ? 'chevronDown' : 'chevronRight'} />}
          onClick={() => setOpen((o) => !o)}
        />
        {block.state === 'running' && <Spinner size="sm" aria-label="Running" />}
        <Badge label={STATE[block.state].label} variant={STATE[block.state].variant} />
        <StepTime block={block} />
      </div>
      {isOpen && block.result && (
        <div
          style={{
            margin: 0,
            paddingInlineStart: 'var(--spacing-4)',
            whiteSpace: 'pre-wrap',
            overflowWrap: 'anywhere',
            maxHeight: '12rem',
            overflowY: 'auto',
          }}
        >
          <Text type="supporting">{block.result}</Text>
        </div>
      )}
    </div>
  )
}
