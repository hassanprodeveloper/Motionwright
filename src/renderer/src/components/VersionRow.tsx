import { Badge } from '@astryxdesign/core/Badge'
import { ListItem } from '@astryxdesign/core/List'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { VersionRowView } from '../lib/versions-view'

type Props = { row: VersionRowView; isSelected: boolean; onSelect: () => void }

export function VersionRow({ row, isSelected, onSelect }: Props) {
  return (
    <ListItem
      label={row.id}
      description={<Text type="supporting">{`${row.request} · ${row.time}`}</Text>}
      endContent={
        <Stack direction="horizontal" gap={1}>
          <Badge label={row.stage} variant={row.stage === 'Draft' ? 'warning' : undefined} />
          {row.isCurrent && <Badge label="Current" variant="green" />}
        </Stack>
      }
      isSelected={isSelected}
      onClick={onSelect}
    />
  )
}
