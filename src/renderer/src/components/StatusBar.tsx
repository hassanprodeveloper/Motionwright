import { Button } from '@astryxdesign/core/Button'
import { Icon } from '@astryxdesign/core/Icon'
import { Popover } from '@astryxdesign/core/Popover'
import { Stack } from '@astryxdesign/core/Stack'
import { StatusDot } from '@astryxdesign/core/StatusDot'
import type { ClaudeStatus, ClaudeUsage } from '@shared/claude'
import { NAV_FOOTER } from '../lib/nav-view'
import type { HealthNote, Page } from '../lib/nav-view'
import { statusBarView } from '../lib/usage-view'
import { useNow } from '../lib/use-now'
import { ClaudeUsagePanel } from './ClaudeUsagePanel'
import { NAV_ICONS } from './NavIcons'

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
  const summary = view.limits.map((l) => `${l.percent}%`).join(' · ')
  return (
    <footer className="mw-statusbar" aria-label="Status bar">
      <Stack direction="horizontal" gap={3} vAlign="center" hAlign="between" paddingInline={3}>
        <Popover
          placement="above"
          alignment="start"
          width={360}
          label="Claude status and usage"
          content={
            <ClaudeUsagePanel
              view={view}
              isBusy={isBusy}
              onRefresh={onRefresh}
              onOpenStatus={onOpenStatus}
            />
          }
        >
          <Button
            label={summary ? `Claude · ${summary}` : 'Claude'}
            variant="ghost"
            size="sm"
            icon={<StatusDot variant={view.badge} label={view.label} />}
          />
        </Popover>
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
