import { Skeleton } from '@astryxdesign/core/Skeleton'
import { Stack } from '@astryxdesign/core/Stack'

type Props = { rows?: number; rowHeight?: number }

/** Placeholder rows shaped like a list while the data loads. */
export function LoadingState({ rows = 3, rowHeight = 56 }: Props) {
  return (
    <Stack gap={2} aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} index={i} height={rowHeight} />
      ))}
    </Stack>
  )
}
