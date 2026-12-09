import { Button } from '@astryxdesign/core/Button'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

type Props = {
  count: number
  shown: number
  onSelectAll: () => void
  onClear: () => void
  /** Absent in the picker, which only selects. */
  onDelete?: () => void
}

/** Shown while images are selected: the count, Select all, Clear and (when managing) Delete. */
export function MediaSelectionBar({ count, shown, onSelectAll, onClear, onDelete }: Props) {
  if (count === 0) return null
  return (
    <Stack direction="horizontal" gap={3} vAlign="center" wrap="wrap" role="status">
      <Text>{`${String(count)} selected`}</Text>
      {count < shown && (
        <Button label="Select all" size="sm" variant="ghost" onClick={onSelectAll} />
      )}
      <Button label="Clear" size="sm" variant="ghost" onClick={onClear} />
      {onDelete && <Button label="Delete" size="sm" variant="destructive" onClick={onDelete} />}
    </Stack>
  )
}
