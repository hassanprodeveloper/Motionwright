import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { ClaudeStatus, ClaudeUsage } from '@shared/claude'
import { statusBarView } from '../lib/usage-view'
import { useNow } from '../lib/use-now'

type Props = {
  status: ClaudeStatus | null
  usage: ClaudeUsage | null
  isBusy: boolean
  onRefresh: () => void
  onOpenStatus: () => void
}

/** Thin footer across the whole window: everything about Claude lives here. */
export function StatusBar({ status, usage, isBusy, onRefresh, onOpenStatus }: Props) {
  const view = statusBarView(status, usage, useNow())
  return (
    <footer className="mw-statusbar" aria-label="Claude status">
      <Stack direction="horizontal" gap={3} vAlign="center" hAlign="between" paddingInline={3}>
        <Stack direction="horizontal" gap={3} vAlign="center">
          <Button label="Claude" variant="ghost" size="sm" onClick={onOpenStatus} />
          <Badge label={view.label} variant={view.badge} />
          {view.plan && <Badge label={`Plan: ${view.plan}`} variant="neutral" />}
        </Stack>
        <Stack direction="horizontal" gap={3} vAlign="center">
          {view.limits.map((l) => (
            <Text key={l.label} type="supporting" size="sm">
              {l.label} limit: {l.percent}% used{l.level === 'high' ? ' (almost full)' : ''} ·
              resets in {l.resets}
            </Text>
          ))}
          {view.limitsNote && (
            <Text type="supporting" size="sm">
              {view.limitsNote}
            </Text>
          )}
          <Button
            label="Refresh status"
            variant="ghost"
            size="sm"
            isLoading={isBusy}
            onClick={onRefresh}
          />
        </Stack>
      </Stack>
    </footer>
  )
}
