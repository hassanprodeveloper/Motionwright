import { Button } from '@astryxdesign/core/Button'
import { Icon } from '@astryxdesign/core/Icon'
import { IconButton } from '@astryxdesign/core/IconButton'
import { Popover } from '@astryxdesign/core/Popover'
import { Stack } from '@astryxdesign/core/Stack'
import { StatusDot } from '@astryxdesign/core/StatusDot'
import type { ClaudeStatus, ClaudeUsage } from '@shared/claude'
import { NAV_FOOTER } from '../lib/nav-view'
import type { HealthNote, Page } from '../lib/nav-view'
import { statusBarView } from '../lib/usage-view'
import { useNow } from '../lib/use-now'
import { ClaudeUsagePanel } from './ClaudeUsagePanel'
import { NAV_ICONS, REFRESH_ICON, SPARK_ICON } from './NavIcons'

type Props = {
  status: ClaudeStatus | null
  usage: ClaudeUsage | null
  isBusy: boolean
  tools: HealthNote
  onRefresh: () => void
  onOpenStatus: () => void
  onGo: (page: Page) => void
}

/** Thin bar across the whole window: Claude in one panel on the left; Activity, Setup, Settings and tool health on the right. */
export function StatusBar({ status, usage, isBusy, tools, onRefresh, onOpenStatus, onGo }: Props) {
  const view = statusBarView(status, usage, useNow())
  const fill = Math.min(100, view.limits[0]?.percent ?? 0)
  const summary =
    view.limits.map((l) => `${String(l.percent)}% ${l.short}`).join(' · ') || view.label
  return (
    <footer className="mw-statusbar" aria-label="Status bar">
      <Stack direction="horizontal" gap={3} vAlign="center" hAlign="between" paddingInline={3}>
        <Stack direction="horizontal" gap={1} vAlign="center">
          <Popover
            placement="above"
            alignment="start"
            width={360}
            label="Claude status and usage"
            content={
              <ClaudeUsagePanel
                view={view}
                isBusy={isBusy}
                needsSetup={status !== null && status.state !== 'ready'}
                onRefresh={onRefresh}
                onOpenStatus={onOpenStatus}
              />
            }
          >
            <button type="button" className="mw-usage">
              <span className="mw-usage-label">Used</span>
              <span className="mw-usage-spark">
                <Icon icon={SPARK_ICON} />
              </span>
              <span className="mw-usage-track" aria-hidden="true">
                <span className="mw-usage-fill" style={{ width: `${String(fill)}%` }} />
              </span>
              <span>{summary}</span>
            </button>
          </Popover>
          <IconButton
            label="Refresh status"
            variant="ghost"
            size="sm"
            isLoading={isBusy}
            icon={<Icon icon={REFRESH_ICON} />}
            onClick={onRefresh}
          />
        </Stack>
        <Stack direction="horizontal" gap={1} vAlign="center">
          {NAV_FOOTER.map((i) => (
            <Button
              key={i.id}
              label={i.label}
              variant="ghost"
              size="sm"
              icon={<Icon icon={NAV_ICONS[i.id]} />}
              onClick={() => onGo(i.id)}
            />
          ))}
          <Button
            label={tools.label}
            variant="ghost"
            size="sm"
            icon={<StatusDot variant={tools.status} label={tools.label} />}
            onClick={() => onGo('setup')}
          />
        </Stack>
      </Stack>
    </footer>
  )
}
