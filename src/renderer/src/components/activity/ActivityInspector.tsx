import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { Divider } from '@astryxdesign/core/Divider'
import { HStack } from '@astryxdesign/core/HStack'
import { Heading, Text } from '@astryxdesign/core/Text'
import { List, ListItem } from '@astryxdesign/core/List'
import { MetadataList, MetadataListItem } from '@astryxdesign/core/MetadataList'
import { ProgressBar } from '@astryxdesign/core/ProgressBar'
import { StatusDot } from '@astryxdesign/core/StatusDot'
import { Timestamp } from '@astryxdesign/core/Timestamp'
import { Token } from '@astryxdesign/core/Token'
import { VStack } from '@astryxdesign/core/VStack'
import type { ActivityRun } from '@shared/activity'
import {
  STATUS_LABEL,
  formatMs,
  runActions,
  runDot,
  runDuration,
  runTitle,
} from '../../lib/runs-view'

export type RunActions = {
  onCancel: (r: ActivityRun) => void
  onRetry: (r: ActivityRun) => void
  onFix: (r: ActivityRun) => void
  onOpen: (r: ActivityRun) => void
}

type Props = { run: ActivityRun; now: number } & RunActions

/** Detail of one run: actions, facts, the error and the step timeline (incident-console inspector). */
export function ActivityInspector({ run, now, onCancel, onRetry, onFix, onOpen }: Props) {
  const dot = runDot(run.status)
  const can = runActions(run)
  const isRunning = run.status === 'running' && run.fraction !== undefined
  return (
    <VStack gap={4} padding={4}>
      <VStack gap={2}>
        <HStack gap={2} vAlign="center">
          <StatusDot
            variant={dot.variant}
            isPulsing={dot.isPulsing}
            label={STATUS_LABEL[run.status]}
          />
          <Token
            size="sm"
            label={STATUS_LABEL[run.status]}
            color={run.status === 'failed' ? 'red' : 'default'}
          />
        </HStack>
        <Heading level={2}>{run.generationTitle}</Heading>
        <Text type="supporting" color="secondary">
          {runTitle(run)}
        </Text>
      </VStack>
      <HStack gap={2} wrap="wrap">
        <Button label="Open generation" size="sm" onClick={() => onOpen(run)} />
        {can.cancel && (
          <Button label="Cancel" size="sm" variant="secondary" onClick={() => onCancel(run)} />
        )}
        {can.retry && (
          <Button label="Retry" size="sm" variant="secondary" onClick={() => onRetry(run)} />
        )}
        {can.fix && (
          <Button label="Fix with agent" size="sm" variant="primary" onClick={() => onFix(run)} />
        )}
      </HStack>
      {isRunning && (
        <ProgressBar
          label="Progress"
          isLabelHidden
          value={Math.round((run.fraction ?? 0) * 100)}
          hasValueLabel
        />
      )}
      {run.error && <Banner status="error" title="What went wrong" description={run.error} />}
      <Divider />
      <MetadataList columns="single" label={{ position: 'start', width: 96 }}>
        <MetadataListItem label="Kind">
          <Text>
            {run.kind === 'render'
              ? 'Render'
              : run.kind === 'voiceover'
                ? 'Voiceover'
                : 'Agent turn'}
          </Text>
        </MetadataListItem>
        <MetadataListItem label="Started">
          {run.startedAt === undefined ? (
            <Text>Unknown</Text>
          ) : (
            <Timestamp value={run.startedAt} format="date_time" />
          )}
        </MetadataListItem>
        <MetadataListItem label="Duration">
          <Text>{runDuration(run, now)}</Text>
        </MetadataListItem>
      </MetadataList>
      <Divider />
      <VStack gap={2}>
        <Heading level={3}>Steps</Heading>
        {run.steps.length === 0 ? (
          <Text type="supporting" color="secondary">
            No steps were saved for this run.
          </Text>
        ) : (
          <List density="compact">
            {run.steps.map((s, i) => (
              <ListItem
                key={`${s.at ?? 0}-${i}`}
                label={s.label}
                description={s.detail}
                endContent={
                  <Text type="supporting" color="secondary">
                    {s.ms !== undefined ? formatMs(s.ms) : s.state === 'failed' ? 'Failed' : ''}
                  </Text>
                }
              />
            ))}
          </List>
        )}
      </VStack>
    </VStack>
  )
}
