import type { ReactNode } from 'react'
import { Badge } from '@astryxdesign/core/Badge'
import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { SummaryRow } from '../../lib/chat-view'

type BadgeVariant = 'neutral' | 'success' | 'warning' | 'error' | 'info'
type Status = { label: string; variant?: BadgeVariant }

type ShellProps = {
  /** Small label above the title: the kind of card ("Brief", "Plan"). */
  eyebrow?: string
  title?: string
  status?: Status
  tone?: 'default' | 'muted' | 'red'
  isCompact?: boolean
  children?: ReactNode
  /** Inline actions, at the foot of the card. */
  actions?: ReactNode
}

/** The one frame every in-chat card uses: eyebrow, title, status badge, grouped body, inline actions. */
export function CardShell({
  eyebrow,
  title,
  status,
  tone = 'default',
  isCompact,
  children,
  actions,
}: ShellProps) {
  return (
    <Card variant={tone} padding={isCompact ? 3 : undefined}>
      <Stack gap={3}>
        <Stack direction="horizontal" gap={2} vAlign="start" hAlign="between">
          <Stack gap={1}>
            {eyebrow && (
              <Text type="supporting" size="sm">
                {eyebrow}
              </Text>
            )}
            {title && <Heading level={4}>{title}</Heading>}
          </Stack>
          {status && <Badge label={status.label} variant={status.variant ?? 'neutral'} />}
        </Stack>
        {children}
        {actions && (
          <Stack direction="horizontal" gap={2} wrap="wrap">
            {actions}
          </Stack>
        )}
      </Stack>
    </Card>
  )
}

type SummaryProps = { eyebrow: string; title?: string; status: Status; rows?: SummaryRow[] }

/** What a sent or decided card collapses to: a compact read-only list of label and value. */
export function SummaryCard({ eyebrow, title, status, rows = [] }: SummaryProps) {
  return (
    <CardShell eyebrow={eyebrow} title={title} status={status} isCompact>
      {rows.length > 0 && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'max-content minmax(0, 1fr)',
            columnGap: 'var(--spacing-4)',
            rowGap: 'var(--spacing-1)',
          }}
        >
          {rows.map((r) => (
            <div key={r.label} style={{ display: 'contents' }}>
              <Text type="supporting">{r.label}</Text>
              <div style={{ overflowWrap: 'anywhere' }}>
                <Text>{r.value}</Text>
              </div>
            </div>
          ))}
        </div>
      )}
    </CardShell>
  )
}
