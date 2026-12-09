import { useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { Badge } from '@astryxdesign/core/Badge'
import { Card } from '@astryxdesign/core/Card'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import {
  Table,
  TableSelectionToolbar,
  pixel,
  proportional,
  useTableSelection,
  useTableSelectionState,
  useTableSortable,
  useTableSortableState,
  useTableTreeData,
  useTableTreeState,
} from '@astryxdesign/core/Table'
import type { TableColumn } from '@astryxdesign/core/Table'
import type { StorageUsage } from '@shared/storage'
import { formatSize } from '../lib/storage-view'
import { compareRows, treeRows } from '../lib/storage-tree-view'
import type { SortKey, TreeRow } from '../lib/storage-tree-view'
import { EmptyState } from './states/EmptyState'

type Props = {
  generations: StorageUsage['generations']
  /** The bulk actions for the selected video ids; the toolbar shows while something is selected. */
  actions: (ids: string[], clear: () => void) => ReactNode
}

const size = (bytes: number): string => (bytes === 0 ? '-' : formatSize(bytes))
const sizeColumn = (key: Exclude<SortKey, 'name'>, header: string): TableColumn<TreeRow> => ({
  key,
  header,
  width: pixel(90),
  align: 'end',
  sortable: true,
  renderCell: (r) => <Text color="secondary">{size(r[key])}</Text>,
})
const columns: TableColumn<TreeRow>[] = [
  {
    key: 'name',
    header: 'Name',
    width: proportional(2, { minWidth: 120 }),
    sortable: true,
    renderCell: (r) => (
      <Stack direction="horizontal" gap={2} vAlign="center">
        <Text weight={r.kind === 'generation' ? 'semibold' : undefined}>{r.name}</Text>
        {r.isCurrent && <Badge label="Current" variant="green" />}
      </Stack>
    ),
  },
  sizeColumn('current', 'Current'),
  sizeColumn('history', 'History'),
  sizeColumn('total', 'Total'),
]

/** Videos with their versions underneath: sortable sizes, and a checkbox on each video for bulk actions. */
export function StorageTree({ generations, actions }: Props) {
  const data = useMemo(() => treeRows(generations), [generations])
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set())
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const sortable = useTableSortableState<TreeRow, SortKey>({
    data,
    comparators: {
      name: compareRows('name'),
      current: compareRows('current'),
      history: compareRows('history'),
      total: compareRows('total'),
    },
  })
  const { visibleData, treeConfig } = useTableTreeState<TreeRow>({
    data,
    idKey: 'id',
    expandedIds: expanded,
    onExpandedIdsChange: setExpanded,
    sortSiblings: sortable.applySort,
  })
  const tree = useTableTreeData({ ...treeConfig, hasExpandAllControl: true })
  const sort = useTableSortable<TreeRow, SortKey>(sortable.sortConfig)
  const { selectionConfig, selectionState } = useTableSelectionState<TreeRow>({
    data: visibleData,
    idKey: 'id',
    selectedKeys: selected,
    setSelectedKeys: setSelected,
    getIsItemSelectable: (r) => r.kind === 'generation',
  })
  const selection = useTableSelection<TreeRow>({ ...selectionConfig, getRowLabel: (r) => r.name })
  if (data.length === 0)
    return (
      <EmptyState
        title="No videos yet"
        description="Space used by your generations appears here."
        isCompact
      />
    )
  return (
    <Stack gap={2}>
      {selectionState.hasSelection && (
        <TableSelectionToolbar
          selection={selectionState}
          startContent={actions([...selectionState.selectedKeys], selectionState.clearSelection)}
        />
      )}
      <Card padding={0}>
        <Table<TreeRow>
          data={visibleData}
          columns={columns}
          idKey="id"
          density="compact"
          plugins={{ selection, tree, sort }}
        />
      </Card>
    </Stack>
  )
}
