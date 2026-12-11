import { useState, type ReactNode } from 'react'
import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { emptyTrashPrompt } from '../../lib/storage/storage-view'
import { useStorage } from '../../lib/storage/use-storage'
import { useFailure } from '../../lib/use-failure'
import { useNow } from '../../lib/use-now'
import { AppModal } from '../AppModal'
import { ErrorState } from '../states/ErrorState'
import { StoragePage } from './StoragePage'

type Confirm = { trashId?: string; name?: string; bytes: number } | null

/**
 * Storage page (spec 053 AC-33–36, 46): usage, trash and export from `storage:*`. Deleting from the
 * trash asks first, with the size the dry run measured.
 */
export function StorageScreen(props: { onOpenSession: (sessionId: string) => void }): ReactNode {
  const s = useStorage()
  const now = useNow()
  const { failure, run, clear } = useFailure()
  const [confirm, setConfirm] = useState<Confirm>(null)
  if (s.error && !s.usage) return <ErrorState message={s.error} onRetry={() => void s.retry()} />
  const askEmpty = (trashId?: string): void => {
    const name = trashId ? s.trash.find((t) => t.id === trashId)?.name : undefined
    void run(s.measure(trashId).then((bytes) => setConfirm({ trashId, name, bytes })))
  }
  const prompt =
    confirm &&
    emptyTrashPrompt(confirm.trashId ? (confirm.name ?? 'this item') : undefined, confirm.bytes)
  return (
    <Stack gap={2}>
      {failure && <Banner status="error" title={failure} isDismissable onDismiss={clear} />}
      <StoragePage
        usage={s.usage}
        trash={s.trash}
        exportProgress={s.exportProgress}
        now={new Date(now)}
        onRefresh={() => void run(s.refresh())}
        onRestore={(id) => void run(s.restore(id))}
        onEmptyTrash={askEmpty}
        onExport={() => void run(s.exportAll())}
        onCancelExport={() => void run(s.cancelExport())}
        onOpenSession={props.onOpenSession}
      />
      <AppModal
        isOpen={prompt !== null}
        onClose={() => setConfirm(null)}
        title={prompt?.title ?? ''}
        footer={
          <>
            <Button
              label={prompt?.confirm ?? 'Delete'}
              variant="destructive"
              onClick={() => {
                const c = confirm
                setConfirm(null)
                if (c) void run(s.empty(c.trashId))
              }}
            />
            <Button label="Cancel" variant="ghost" onClick={() => setConfirm(null)} />
          </>
        }
      >
        <Text>{prompt?.body}</Text>
      </AppModal>
    </Stack>
  )
}
