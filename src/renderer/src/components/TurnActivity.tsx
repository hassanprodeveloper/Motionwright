import { useState } from 'react'
import type { ReactNode } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Icon } from '@astryxdesign/core/Icon'
import { Spinner } from '@astryxdesign/core/Spinner'
import { Text } from '@astryxdesign/core/Text'
import type { ChatBlock } from '@shared/blocks-stream'
import { activityLine } from '../lib/activity-view'
import type { Run } from '../lib/chat-state'
import { formatElapsed, workedLabel } from '../lib/turn-view'
import type { Turn } from '../lib/turn-view'
import { useNow } from '../lib/use-now'

type Props = {
  turn: Turn
  run?: Run
  /** Draws one step (thinking, tool or research) the way the transcript does. */
  renderStep: (block: ChatBlock) => ReactNode
}

const list = {
  display: 'grid',
  gap: 'var(--spacing-2)',
  paddingInlineStart: 'var(--spacing-3)',
  borderInlineStart: '2px solid var(--color-border)',
  minWidth: 0,
} as const

/** While Claude works: what it is doing now, the time so far, and the steps taken. */
function LiveActivity({ turn, run, renderStep }: Props) {
  const now = useNow(1000)
  const start =
    run?.start ??
    turn.steps.flatMap((s) =>
      s.type === 'tool' || s.type === 'thinking' ? [s.startedAt ?? now] : [],
    )[0]
  return (
    <div style={{ display: 'grid', gap: 'var(--spacing-2)', minWidth: 0 }} role="status">
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)' }}>
        <Spinner size="sm" aria-label="Working" />
        <Text weight="semibold">{activityLine([...turn.steps, ...turn.rest])}</Text>
        {start !== undefined && (
          <Text type="supporting" size="sm">
            {formatElapsed(now - start)}
          </Text>
        )}
      </div>
      {turn.steps.length > 0 && <div style={list}>{turn.steps.map(renderStep)}</div>}
    </div>
  )
}

/** After the turn: one collapsed row, "Worked for 59s", that opens to the steps. */
function WorkedRow({ turn, run, renderStep }: Props) {
  const [isOpen, setOpen] = useState(false)
  return (
    <div style={{ display: 'grid', gap: 'var(--spacing-2)', minWidth: 0 }}>
      <div>
        <Button
          variant="ghost"
          size="sm"
          label={workedLabel(turn, run)}
          aria-expanded={isOpen}
          icon={<Icon icon={isOpen ? 'chevronDown' : 'chevronRight'} />}
          onClick={() => setOpen((o) => !o)}
        />
      </div>
      {isOpen && <div style={list}>{turn.steps.map(renderStep)}</div>}
    </div>
  )
}

/** The activity part of an assistant turn; nothing for a finished turn that took no steps. */
export function TurnActivity(props: Props) {
  if (props.turn.isLive) return <LiveActivity {...props} />
  return props.turn.steps.length > 0 ? <WorkedRow {...props} /> : null
}
