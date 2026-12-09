import { useState } from 'react'
import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { Icon } from '@astryxdesign/core/Icon'
import { Spinner } from '@astryxdesign/core/Spinner'
import { Text } from '@astryxdesign/core/Text'
import type { StreamBlock } from '@shared/blocks-stream'
import { toolInputText, toolLabel } from '../../lib/stream-view'
import { StepTime } from '../StepTime'

type Block = Extract<StreamBlock, { type: 'tool' }>

const STATE = {
  running: { label: 'Running', variant: 'info' },
  done: { label: 'Done', variant: 'success' },
  failed: { label: 'Failed', variant: 'error' },
} as const

const pre = {
  margin: 0,
  whiteSpace: 'pre-wrap',
  overflowWrap: 'anywhere',
  maxHeight: '12rem',
  overflowY: 'auto',
  fontFamily: 'var(--font-family-mono, monospace)',
} as const

/** A compact live row for one tool call; expands to the input and the result. */
export function ToolBlock({ block }: { block: Block }) {
  const [isOpen, setOpen] = useState(false)
  const input = toolInputText(block.input)
  const canOpen = input !== '' || Boolean(block.result)
  return (
    <div style={{ display: 'grid', gap: 'var(--spacing-1)', minWidth: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)' }}>
        <Button
          variant="ghost"
          size="sm"
          label={toolLabel(block.name, block.input)}
          isDisabled={!canOpen}
          aria-expanded={isOpen}
          icon={<Icon icon={isOpen ? 'chevronDown' : 'chevronRight'} />}
          onClick={() => setOpen((o) => !o)}
        />
        {block.state === 'running' && <Spinner size="sm" aria-label="Running" />}
        <Badge label={STATE[block.state].label} variant={STATE[block.state].variant} />
        <StepTime block={block} />
      </div>
      {isOpen && (
        <div
          style={{
            display: 'grid',
            gap: 'var(--spacing-2)',
            paddingInlineStart: 'var(--spacing-4)',
          }}
        >
          {input && (
            <div style={pre}>
              <Text type="supporting">{input}</Text>
            </div>
          )}
          {block.result && (
            <div style={pre}>
              <Text type="supporting">{block.result}</Text>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
