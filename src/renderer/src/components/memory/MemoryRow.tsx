import type { ReactNode } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { Memory } from '@shared/memory'
import { preview } from '../../lib/memory/memory-view'

type Props = {
  memory: Memory
  onEdit: (memory: Memory) => void
  onDelete: (memory: Memory) => void
}

/** One memory in the list: title, the first line of its text, Edit and Delete. */
export function MemoryRow({ memory, onEdit, onDelete }: Props): ReactNode {
  return (
    <div data-memory-id={memory.id}>
      <Stack direction="horizontal" gap={3} hAlign="between" vAlign="center">
        <Stack gap={0.5}>
          <Text weight="semibold">{memory.title}</Text>
          <Text type="supporting" color="secondary">
            {preview(memory.body)}
          </Text>
        </Stack>
        <Stack direction="horizontal" gap={1}>
          <Button label="Edit" variant="ghost" size="sm" onClick={() => onEdit(memory)} />
          <Button label="Delete" variant="ghost" size="sm" onClick={() => onDelete(memory)} />
        </Stack>
      </Stack>
    </div>
  )
}
