import { ProgressBar } from '@astryxdesign/core/ProgressBar'
import { Spinner } from '@astryxdesign/core/Spinner'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

type Props = {
  label: string
  detail?: string
  /** 0 to 100. Omit when the length is unknown. */
  percent?: number
}

/** Work is running (Claude is answering, a render is in the queue, a module is downloading). */
export function GeneratingState({ label, detail, percent }: Props) {
  return (
    <Stack gap={2} role="status">
      <Stack direction="horizontal" gap={2} align="center">
        <Spinner size="sm" aria-label={label} />
        <Text weight="semibold">{label}</Text>
        {percent !== undefined && <Text type="supporting">{percent}%</Text>}
      </Stack>
      {detail && <Text type="supporting">{detail}</Text>}
      <ProgressBar
        label={label}
        isLabelHidden
        value={percent ?? 0}
        isIndeterminate={percent === undefined}
      />
    </Stack>
  )
}
