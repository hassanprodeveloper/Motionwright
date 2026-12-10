import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { ProgressBar } from '@astryxdesign/core/ProgressBar'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { StatusBarView } from '../lib/usage-view'

type Props = {
  view: StatusBarView
  isBusy: boolean
  /** True when Claude is not ready (signed out, missing, broken): only then the setup button shows. */
  needsSetup: boolean
  onRefresh: () => void
  onOpenStatus: () => void
}

/** The one Claude panel: readiness, plan, each limit with its reset time, refresh and setup. */
export function ClaudeUsagePanel({ view, isBusy, needsSetup, onRefresh, onOpenStatus }: Props) {
  return (
    <Stack gap={3}>
      <Stack direction="horizontal" gap={2} vAlign="center" hAlign="between">
        <Heading level={4}>Claude</Heading>
        <Stack direction="horizontal" gap={2} vAlign="center">
          <Badge label={view.label} variant={view.badge} />
          {view.plan && <Badge label={view.plan} variant="neutral" />}
        </Stack>
      </Stack>
      {view.limits.map((l) => (
        <Stack key={l.label} gap={1}>
          <Stack direction="horizontal" hAlign="between">
            <Text size="sm">
              {l.label} · resets in {l.resets}
            </Text>
            <Text size="sm">{l.percent}%</Text>
          </Stack>
          <ProgressBar
            label={`${l.label} limit used`}
            isLabelHidden
            value={l.percent}
            variant={l.level === 'high' ? 'warning' : 'success'}
          />
        </Stack>
      ))}
      {view.limitsNote && (
        <Text type="supporting" size="sm">
          {view.limitsNote}
        </Text>
      )}
      <Stack direction="horizontal" gap={2}>
        <Button label="Refresh status" size="sm" isLoading={isBusy} onClick={onRefresh} />
        {needsSetup && (
          <Button label="Claude setup" size="sm" variant="primary" onClick={onOpenStatus} />
        )}
      </Stack>
    </Stack>
  )
}
