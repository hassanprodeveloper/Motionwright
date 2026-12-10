import type { ReactElement } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { HStack } from '@astryxdesign/core/HStack'
import { Heading } from '@astryxdesign/core/Heading'
import { ProgressBar } from '@astryxdesign/core/ProgressBar'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import type { ExportProgress, StorageUsage, TrashItem } from '@shared/assets/storage'
import { StorageTree } from './StorageTree'
import { TrashSection } from './TrashSection'
import { UsageCard } from './UsageCard'

export type StoragePageProps = {
  usage: StorageUsage | undefined
  trash: readonly TrashItem[]
  /** Live export progress (`storage:exportProgress`), absent when no export ran. */
  exportProgress?: ExportProgress
  now: Date
  onRefresh: () => void
  onRestore: (trashId: string) => void
  /** One item, or all when `trashId` is absent (confirms with the dry-run size first). */
  onEmptyTrash: (trashId?: string) => void
  onExport: () => void
  onCancelExport: () => void
  /** Jumps to the session of a tree row. */
  onOpenSession: (sessionId: string) => void
}

const EXPORT_TEXT: Record<ExportProgress['stage'], string> = {
  counting: 'Counting files…',
  writing: 'Writing the zip…',
  done: 'Export finished.',
  cancelled: 'Export cancelled.',
  failed: 'Export failed.',
}

function ExportRow(
  props: Pick<StoragePageProps, 'exportProgress' | 'onExport' | 'onCancelExport'>,
) {
  const p = props.exportProgress
  const running = p?.stage === 'counting' || p?.stage === 'writing'
  return (
    <VStack gap={2}>
      <HStack gap={2} vAlign="center">
        <Button label="Export all data" onClick={props.onExport} isDisabled={running} />
        {running ? <Button label="Cancel" variant="ghost" onClick={props.onCancelExport} /> : null}
      </HStack>
      {p ? (
        <>
          {running ? (
            <ProgressBar
              label={EXPORT_TEXT[p.stage]}
              value={p.doneFiles}
              max={Math.max(1, p.totalFiles)}
              isIndeterminate={p.stage === 'counting'}
            />
          ) : (
            <Text type="supporting" color="secondary">
              {p.error ? `${EXPORT_TEXT[p.stage]} ${p.error}` : EXPORT_TEXT[p.stage]}
            </Text>
          )}
        </>
      ) : null}
    </VStack>
  )
}

/**
 * Disk use and data control (PRD R8, ADR 0009): `UsageCard` (category bars, free space, low-disk `Banner`),
 * the `StorageTree` (session → output → version), the `TrashSection`, and "Export all data" with a
 * `ProgressBar`. Modules are counted in the bars only; removing them stays on the Setup page.
 */
export function StoragePage(props: StoragePageProps): ReactElement {
  return (
    <VStack gap={5} padding={4}>
      <HStack gap={2} hAlign="between" vAlign="center">
        <Heading level={1}>Storage</Heading>
        <Button label="Refresh" variant="ghost" onClick={props.onRefresh} />
      </HStack>
      {props.usage ? <UsageCard usage={props.usage} /> : <Skeleton />}
      <ExportRow {...props} />
      <VStack gap={2}>
        <Heading level={2}>Chats and outputs</Heading>
        {props.usage ? (
          <StorageTree sessions={props.usage.sessions} onOpenSession={props.onOpenSession} />
        ) : (
          <Skeleton />
        )}
      </VStack>
      <TrashSection
        trash={props.trash}
        now={props.now}
        onRestore={props.onRestore}
        onEmptyTrash={props.onEmptyTrash}
      />
    </VStack>
  )
}
