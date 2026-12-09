import { HStack } from '@astryxdesign/core/HStack'
import { LayoutHeader } from '@astryxdesign/core/Layout'
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl'
import { StackItem } from '@astryxdesign/core/Stack'
import { Heading, Text } from '@astryxdesign/core/Text'
import type { KindFilter, StatusFilter } from '../../lib/runs-view'

type Props = {
  counts: { active: number; failed: number }
  status: StatusFilter
  kind: KindFilter
  onStatus: (v: StatusFilter) => void
  onKind: (v: KindFilter) => void
}

/** Title, live counts and the two filters (incident-console header). */
export function ActivityHeader({ counts, status, kind, onStatus, onKind }: Props) {
  return (
    <LayoutHeader hasDivider>
      <HStack gap={3} vAlign="center" wrap="wrap">
        <StackItem size="fill">
          <HStack gap={2} vAlign="center">
            <Heading level={1}>Activity</Heading>
            <Text type="supporting" color="secondary">
              {counts.active} running · {counts.failed} failed
            </Text>
          </HStack>
        </StackItem>
        <SegmentedControl
          label="Filter by status"
          value={status}
          onChange={(v) => onStatus(v as StatusFilter)}
          size="sm"
        >
          <SegmentedControlItem label="All" value="all" />
          <SegmentedControlItem label="Active" value="active" />
          <SegmentedControlItem label="Done" value="done" />
          <SegmentedControlItem label="Failed" value="failed" />
        </SegmentedControl>
        <SegmentedControl
          label="Filter by kind"
          value={kind}
          onChange={(v) => onKind(v as KindFilter)}
          size="sm"
        >
          <SegmentedControlItem label="All kinds" value="all" />
          <SegmentedControlItem label="Renders" value="render" />
          <SegmentedControlItem label="Voiceover" value="voiceover" />
          <SegmentedControlItem label="Agent work" value="agent" />
        </SegmentedControl>
      </HStack>
    </LayoutHeader>
  )
}
