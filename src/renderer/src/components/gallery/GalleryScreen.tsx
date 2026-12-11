import { useState, type ReactNode } from 'react'
import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { Stack } from '@astryxdesign/core/Stack'
import type { GalleryFilter } from '@shared/assets/gallery'
import type { OutputRef } from '@shared/outputs'
import { useGallery } from '../../lib/gallery/use-gallery'
import { useFailure } from '../../lib/use-failure'
import { PageHeader } from '../PageHeader'
import { ErrorState } from '../states/ErrorState'
import { LoadingState } from '../states/LoadingState'
import { GalleryPage } from './GalleryPage'
import { OutputDetailDialog } from './OutputDetailDialog'

type Props = {
  filter: GalleryFilter
  onFilter: (filter: GalleryFilter) => void
  onOpenSession: (sessionId: string) => void
  onNewChat: () => void
}

/**
 * Gallery page (spec 053 AC-7–13, 43): every output from every chat via `outputs:*`, the detail dialog,
 * and Undo right after a delete (`outputs:restore`).
 */
export function GalleryScreen(props: Props): ReactNode {
  const g = useGallery(props.filter)
  const { failure, run, clear } = useFailure()
  const [open, setOpen] = useState<OutputRef>()
  const [deleted, setDeleted] = useState<{ title: string; trashId: string }>()
  const exportOne = (ref: OutputRef, versionId?: string): void =>
    void run(g.exportOne(ref, versionId))
  const remove = (ref: OutputRef): void => {
    const title = g.items.find((i) => i.outputId === ref.outputId)?.title ?? 'Output'
    void run(g.remove(ref).then((trashId) => setDeleted({ title, trashId })))
  }
  const undo = (trashId: string): void => {
    setDeleted(undefined)
    void run(g.restore(trashId))
  }
  return (
    <Stack gap={2}>
      <PageHeader title="Gallery" subtitle="Everything your chats made, newest first." />
      {failure && <Banner status="error" title={failure} isDismissable onDismiss={clear} />}
      {deleted && (
        <Banner
          status="success"
          title={`“${deleted.title}” moved to the trash.`}
          isDismissable
          onDismiss={() => setDeleted(undefined)}
          endContent={<Button label="Undo" variant="ghost" onClick={() => undo(deleted.trashId)} />}
        />
      )}
      {g.error && !g.isLoaded ? (
        <ErrorState message={g.error} onRetry={() => void g.retry()} />
      ) : !g.isLoaded ? (
        <LoadingState />
      ) : (
        <GalleryPage
          items={g.items}
          collections={g.collections}
          filter={props.filter}
          onFilter={props.onFilter}
          onOpen={setOpen}
          onOpenSession={props.onOpenSession}
          onRename={(ref, title) => void run(g.rename(ref, title))}
          onExport={(ref) => exportOne(ref)}
          onDelete={remove}
          onAddToCollection={(ref, id) => void run(g.collect(ref, id))}
          onNewChat={props.onNewChat}
        />
      )}
      {open && (
        <OutputDetailDialog
          outputRef={open}
          onClose={() => setOpen(undefined)}
          onExport={(versionId) => exportOne(open, versionId)}
          onOpenSession={(id) => {
            setOpen(undefined)
            props.onOpenSession(id)
          }}
        />
      )}
    </Stack>
  )
}
