import type { ReactNode } from 'react'
import { Card } from '@astryxdesign/core/Card'
import { Stack, StackItem } from '@astryxdesign/core/Stack'
import { StatusDot } from '@astryxdesign/core/StatusDot'
import { Text } from '@astryxdesign/core/Text'
import type { SummaryRow } from '../../lib/chat-view'

type Variant = 'neutral' | 'success' | 'warning' | 'error' | 'info'
type Status = { label: string; variant?: Variant }

type ShellProps = {
  /** The kind of card ("Brief", "Plan"): the supporting line under the title, as on the template's artifact card. */
  eyebrow?: string
  title?: string
  status?: Status
  tone?: 'default' | 'muted' | 'red'
  isCompact?: boolean
  children?: ReactNode
  /** Inline actions, at the foot of the card. */
  actions?: ReactNode
}

const DOT = {
  neutral: 'neutral',
  success: 'success',
  warning: 'warning',
  error: 'error',
  info: 'accent',
} as const

/** The status of a card: the template's dot and a supporting label. */
function StatusLabel({ status }: { status: Status }) {
  return (
    <Stack direction="horizontal" gap={1.5} vAlign="center">
      <StatusDot variant={DOT[status.variant ?? 'neutral']} label={status.label} />
      <Text type="supporting" color="secondary">
        {status.label}
      </Text>
    </Stack>
  )
}

const CARD = { default: 'muted', muted: 'transparent', red: 'red' } as const

/**
 * The one frame every in-chat card uses, in the template's artifact-card language: a muted card,
 * a semibold label with the card kind under it, the status at the end, a grouped body, inline actions.
 */
export function CardShell({
  eyebrow,
  title,
  status,
  tone = 'default',
  isCompact,
  children,
  actions,
}: ShellProps) {
  const hasHeader = eyebrow || title || status
  return (
    <Card variant={CARD[tone]} padding={isCompact ? 3 : 4}>
      <Stack gap={3}>
        {hasHeader && (
          <Stack direction="horizontal" gap={3} vAlign="start">
            <StackItem size="fill">
              <Stack gap={0}>
                <Text type="label" weight="semibold">
                  {title ?? eyebrow}
                </Text>
                {title && eyebrow && (
                  <Text type="supporting" color="secondary">
                    {eyebrow}
                  </Text>
                )}
              </Stack>
            </StackItem>
            {status && <StatusLabel status={status} />}
          </Stack>
        )}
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
              <Text type="supporting" color="secondary">
                {r.label}
              </Text>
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
