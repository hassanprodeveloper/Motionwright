import type { ReactElement } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Collapsible } from '@astryxdesign/core/Collapsible'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { HStack } from '@astryxdesign/core/HStack'
import { Selector } from '@astryxdesign/core/Selector'
import { StatusDot } from '@astryxdesign/core/StatusDot'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import type { ActivityRun } from '@shared/assets/activity'
import type { Tone } from './activity-view'
import { activityRow, msText, sessionOptions } from './activity-view'

export type ActivityLogProps = {
  runs: readonly ActivityRun[]
  /** Session filter; undefined = all chats. */
  sessionId?: string
  onSession: (sessionId: string | undefined) => void
  /** Opens the session at that run. */
  onOpenSession: (sessionId: string) => void
  now: number
}

const DOT: Record<Tone, 'neutral' | 'accent' | 'success' | 'error'> = {
  neutral: 'neutral',
  progress: 'accent',
  success: 'success',
  danger: 'error',
}

function RunItem(props: { run: ActivityRun; now: number; onOpenSession: (id: string) => void }) {
  const { run } = props
  const row = activityRow(run, props.now)
  const facts = [row.session, row.status, row.duration].filter(Boolean).join(' · ')
  return (
    <Collapsible
      defaultIsOpen={false}
      trigger={
        <HStack gap={2} vAlign="center">
          <StatusDot
            variant={DOT[row.tone]}
            label={row.status}
            isPulsing={row.tone === 'progress'}
          />
          <VStack gap={0.5}>
            <Text weight="semibold">{row.title}</Text>
            <Text type="supporting" color="secondary">
              {facts}
            </Text>
          </VStack>
        </HStack>
      }
    >
      <VStack gap={1} padding={2}>
        {run.error ? <Text color="secondary">{run.error}</Text> : null}
        {run.steps.length === 0 ? (
          <Text type="supporting" color="secondary">
            No steps recorded.
          </Text>
        ) : (
          run.steps.map((s, i) => (
            <Text key={`${String(i)}-${s.label}`} type="supporting">
              {[s.label, s.detail, s.ms === undefined ? undefined : msText(s.ms)]
                .filter(Boolean)
                .join(' · ')}
            </Text>
          ))
        )}
        <HStack gap={2}>
          <Button
            label="Open chat"
            variant="ghost"
            onClick={() => props.onOpenSession(run.sessionId)}
          />
        </HStack>
      </VStack>
    </Collapsible>
  )
}

/**
 * The activity log (PRD R8, replaces spec 037's page): a session `Selector`, then one `Collapsible` per
 * `activityRow` with a `StatusDot` by tone, expanding to its steps (tool calls or the job step).
 * `EmptyState` "No activity yet".
 */
export function ActivityLog(props: ActivityLogProps): ReactElement {
  const runs = props.sessionId
    ? props.runs.filter((r) => r.sessionId === props.sessionId)
    : props.runs
  return (
    <VStack gap={4} padding={4}>
      <Selector
        label="Chat"
        value={props.sessionId ?? ''}
        options={sessionOptions(props.runs)}
        onChange={(value) => props.onSession(value || undefined)}
      />
      {runs.length === 0 && props.sessionId ? (
        <EmptyState
          title="No activity in this chat"
          description="Pick another chat or show every chat."
          actions={<Button label="Show all chats" onClick={() => props.onSession(undefined)} />}
        />
      ) : runs.length === 0 ? (
        <EmptyState
          title="No activity yet"
          description="Agent turns and jobs show up here while they run."
        />
      ) : (
        <VStack gap={2}>
          {runs.map((r) => (
            <RunItem key={r.id} run={r} now={props.now} onOpenSession={props.onOpenSession} />
          ))}
        </VStack>
      )}
    </VStack>
  )
}
