import type { ReactNode } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { ProgressBar } from '@astryxdesign/core/ProgressBar'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

type Props = {
  label: string
  /** Null while loading. */
  value: string | null
  error: string | null
  onRetry: () => void
  /** 0 to 100: shows a usage bar under the value. */
  percent?: number
  /** Where the card leads (an existing page). */
  action?: ReactNode
}

/** One number of the dashboard, with its own loading and error state. */
export function KpiCard({ label, value, error, onRetry, percent, action }: Props) {
  return (
    <Card>
      <Stack gap={2} align="start">
        {error ? (
          <>
            <Text type="supporting">Could not load {label.toLowerCase()}</Text>
            <Button label="Retry" size="sm" onClick={onRetry} />
          </>
        ) : value === null ? (
          <Skeleton width={80} height={32} />
        ) : (
          <Text type="display-3" weight="bold">
            {value}
          </Text>
        )}
        <Text type="supporting">{label}</Text>
        {percent !== undefined && !error && value !== null && (
          <ProgressBar label={`${label} share of disk`} isLabelHidden value={percent} />
        )}
        {action}
      </Stack>
    </Card>
  )
}
