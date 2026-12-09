import { Collapsible } from '@astryxdesign/core/Collapsible'
import { Spinner } from '@astryxdesign/core/Spinner'
import { Text } from '@astryxdesign/core/Text'
import type { Activity, TurnClock } from '@shared/blocks-stream'
import { activityLine, stepsBelowHeadline } from '../lib/activity-view'
import { formatElapsed, liveStart, workedLabel } from '../lib/turn-view'
import type { Turn } from '../lib/turn-view'
import { useNow } from '../lib/use-now'
import { StepCalls } from './blocks/StepCalls'

type Props = {
  turn: Turn
  generationId: string
  clock?: TurnClock
  activity?: Activity
}

/** While Claude works: what it is doing now, the time so far, and the steps taken (the template's tool-call group). */
function LiveActivity({ turn, clock, activity, generationId }: Props) {
  const now = useNow(1000)
  const start = liveStart(turn, clock)
  const listed = stepsBelowHeadline(turn.steps)
  return (
    <div style={{ display: 'grid', gap: 'var(--spacing-1)', minWidth: 0 }} role="status">
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)' }}>
        <Spinner size="sm" aria-label="Working" />
        <Text type="supporting" weight="medium">
          {activityLine([...turn.steps, ...turn.rest], activity)}
        </Text>
        {start !== undefined && (
          <Text type="supporting" color="secondary">
            {formatElapsed(now - start)}
          </Text>
        )}
      </div>
      {listed.length > 0 && (
        <StepCalls steps={listed} generationId={generationId} defaultIsExpanded />
      )}
    </div>
  )
}

/** After the turn: one collapsed row, "Worked for 59s", that opens to the steps. */
function WorkedRow({ turn, generationId }: Props) {
  return (
    <Collapsible
      defaultIsOpen={false}
      chevronPosition="start"
      trigger={
        <Text type="supporting" weight="medium" color="secondary">
          {workedLabel(turn)}
        </Text>
      }
    >
      <StepCalls
        steps={turn.steps}
        generationId={generationId}
        isExpanded
        label={`${turn.steps.length} ${turn.steps.length === 1 ? 'step' : 'steps'}`}
      />
    </Collapsible>
  )
}

/** The activity part of an assistant turn; nothing for a finished turn that took no steps. */
export function TurnActivity(props: Props) {
  if (props.turn.isLive) return <LiveActivity {...props} />
  return props.turn.steps.length > 0 ? <WorkedRow {...props} /> : null
}
