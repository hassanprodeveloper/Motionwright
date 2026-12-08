import { Badge } from '@astryxdesign/core/Badge'
import type { ClaudeStatus } from '@shared/claude'
import { readinessView } from '../lib/readiness-view'

export function StatusIndicator({ status }: { status: ClaudeStatus | null }) {
  if (!status) return <Badge label="Checking Claude…" variant="neutral" />
  const view = readinessView(status.state)
  return <Badge label={view.label} variant={view.badge} />
}
