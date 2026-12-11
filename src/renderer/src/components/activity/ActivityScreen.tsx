import { useState, type ReactNode } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Stack } from '@astryxdesign/core/Stack'
import { useActivity } from '../../lib/activity/use-activity'
import { screenState } from '../../lib/screen-state'
import { useNow } from '../../lib/use-now'
import { PageHeader } from '../PageHeader'
import { DataState } from '../states/DataState'
import { ActivityLog } from './ActivityLog'

/** Activity page (spec 053 AC-37, 47): live log of agent turns and jobs, filterable by chat. */
export function ActivityScreen(props: {
  onOpenSession: (sessionId: string) => void
  onNewChat: () => void
}): ReactNode {
  const a = useActivity()
  const [sessionId, setSessionId] = useState<string>()
  const now = useNow(1_000)
  const state = screenState({ isLoaded: a.isLoaded, error: a.error, count: a.runs.length })
  return (
    <Stack gap={4}>
      <PageHeader
        title="Activity"
        subtitle="What the agent and the job queue did, newest first."
      />
      <DataState
        state={state}
        error={a.error}
        onRetry={() => void a.retry()}
        empty={{
          title: 'No activity yet',
          description: 'Agent turns and background jobs show up here while they run.',
          actions: <Button label="Start a chat" variant="primary" onClick={props.onNewChat} />,
        }}
      >
        <ActivityLog
          runs={a.runs}
          sessionId={sessionId}
          onSession={setSessionId}
          onOpenSession={props.onOpenSession}
          now={now}
        />
      </DataState>
    </Stack>
  )
}
