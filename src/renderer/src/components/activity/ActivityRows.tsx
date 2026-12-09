import { HStack } from '@astryxdesign/core/HStack'
import { List, ListItem } from '@astryxdesign/core/List'
import { StatusDot } from '@astryxdesign/core/StatusDot'
import { Text } from '@astryxdesign/core/Text'
import { Timestamp } from '@astryxdesign/core/Timestamp'
import { VStack } from '@astryxdesign/core/VStack'
import type { ActivityRun, RunStatus } from '@shared/activity'
import { STATUS_LABEL, runDot, runDuration, runTitle } from '../../lib/runs-view'

const GROUPS: { title: string; statuses: RunStatus[] }[] = [
  { title: 'Active', statuses: ['running', 'queued', 'retrying'] },
  { title: 'Failed', statuses: ['failed', 'interrupted'] },
  { title: 'Done', statuses: ['done'] },
  { title: 'Cancelled', statuses: ['cancelled'] },
]

type Props = {
  runs: ActivityRun[]
  selectedId: string | null
  now: number
  onSelect: (id: string) => void
}

const detailOf = (r: ActivityRun) => {
  const pct =
    r.status === 'running' && r.fraction !== undefined ? ` ${Math.round(r.fraction * 100)}%` : ''
  return `${runTitle(r)} · ${r.label || STATUS_LABEL[r.status]}${pct}`
}

/** Runs grouped by status, one dense row each (incident-console list). */
export function ActivityRows({ runs, selectedId, now, onSelect }: Props) {
  return (
    <VStack gap={0}>
      {GROUPS.map((g) => {
        const items = runs.filter((r) => g.statuses.includes(r.status))
        if (items.length === 0) return null
        return (
          <VStack gap={0} key={g.title}>
            <HStack
              gap={2}
              vAlign="center"
              paddingInline={3}
              paddingBlock={2}
              className="mw-activity-group"
            >
              <Text type="label" color="secondary">
                {g.title}
              </Text>
              <Text type="supporting" color="secondary">
                {items.length}
              </Text>
            </HStack>
            <List density="compact" hasDividers>
              {items.map((r) => {
                const dot = runDot(r.status)
                return (
                  <ListItem
                    key={r.id}
                    label={r.generationTitle}
                    description={detailOf(r)}
                    startContent={
                      <StatusDot
                        variant={dot.variant}
                        isPulsing={dot.isPulsing}
                        label={STATUS_LABEL[r.status]}
                      />
                    }
                    endContent={
                      <HStack gap={3} vAlign="center">
                        <Text type="supporting" color="secondary">
                          {runDuration(r, now)}
                        </Text>
                        {r.startedAt !== undefined && (
                          <Timestamp value={r.startedAt} format="auto" color="secondary" />
                        )}
                      </HStack>
                    }
                    onClick={() => onSelect(r.id)}
                    isSelected={r.id === selectedId}
                  />
                )
              })}
            </List>
          </VStack>
        )
      })}
    </VStack>
  )
}
