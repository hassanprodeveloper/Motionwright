import { Badge } from '@astryxdesign/core/Badge'
import { ListItem } from '@astryxdesign/core/List'
import { Text } from '@astryxdesign/core/Text'
import type { VersionRowView } from '../lib/versions-view'

type Props = { row: VersionRowView; isSelected: boolean; onSelect: () => void }

export function VersionRow({ row, isSelected, onSelect }: Props) {
  return (
    <ListItem
      label={`${row.id} · ${row.stage}`}
      description={<Text type="supporting">{`${row.request} · ${row.time}`}</Text>}
      endContent={row.isCurrent ? <Badge label="Current" variant="green" /> : undefined}
      isSelected={isSelected}
      onClick={onSelect}
    />
  )
}
