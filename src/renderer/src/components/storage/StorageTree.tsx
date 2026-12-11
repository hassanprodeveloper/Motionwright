import type { ReactElement } from 'react'
import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Table } from '@astryxdesign/core/Table'
import { Text } from '@astryxdesign/core/Text'
import type { StorageUsage } from '@shared/assets/storage'
import type { TreeRow } from '../../lib/storage/storage-view'
import { formatBytes, treeRows } from '../../lib/storage/storage-view'

type FlatRow = TreeRow & { key: string; sessionId: string; depth: number }

const flatten = (rows: readonly TreeRow[], sessionId: string, depth: number): FlatRow[] =>
  rows.flatMap((r) => {
    const sid = r.level === 'session' ? r.id : sessionId
    const key = `${sid}/${r.level}/${r.id}`
    return [{ ...r, key, sessionId: sid, depth }, ...flatten(r.children ?? [], sid, depth + 1)]
  })

/** Sessions → outputs → versions in one `Table`, biggest first; a session name opens that chat. */
export function StorageTree(props: {
  sessions: StorageUsage['sessions']
  onOpenSession: (sessionId: string) => void
}): ReactElement {
  const rows = flatten(treeRows(props.sessions), '', 0)
  return (
    <Table<FlatRow>
      data={rows}
      idKey="key"
      density="compact"
      emptyState={
        <EmptyState
          title="Nothing stored yet"
          description="Chats and the outputs they make show up here with their size."
          isCompact
        />
      }
      columns={[
        {
          key: 'name',
          header: 'Name',
          renderCell: (r) => (
            <div style={{ paddingInlineStart: `${String(r.depth * 1.5)}em` }}>
              {r.level === 'session' ? (
                <Button
                  label={r.name}
                  variant="ghost"
                  onClick={() => props.onOpenSession(r.sessionId)}
                />
              ) : (
                <Text>
                  {r.name} {r.level === 'version' && r.isCurrent ? <Badge label="Current" /> : null}
                </Text>
              )}
            </div>
          ),
        },
        {
          key: 'current',
          header: 'Current',
          align: 'end',
          renderCell: (r) => formatBytes(r.current),
        },
        {
          key: 'history',
          header: 'Older',
          align: 'end',
          renderCell: (r) => formatBytes(r.history),
        },
        { key: 'total', header: 'Total', align: 'end', renderCell: (r) => formatBytes(r.total) },
      ]}
    />
  )
}
