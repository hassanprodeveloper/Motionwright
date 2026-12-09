import { useEffect, useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { MediaEntry } from '@shared/media-library'
import { mediaDeletePrompt, mediaEmptyLabel, mediaView } from '../lib/media-view'
import { screenState } from '../lib/screen-state'
import type { MediaLibraryData } from '../lib/use-media'
import { useFileDrop } from '../lib/use-file-drop'
import { DeleteEntryDialog, RenameEntryDialog } from './LibraryDialogs'
import { ImageLightbox } from './ImageLightbox'
import { MediaGrid } from './MediaGrid'
import { DataState } from './states/DataState'

type Props = {
  data: MediaLibraryData
  /** Pick mode: tiles select instead of open, and `onSelectionChange` reports the ids (at most `room`). */
  pick?: { room: number; selected: ReadonlySet<string>; onChange: (ids: Set<string>) => void }
}

const isTyping = (t: EventTarget | null): boolean =>
  t instanceof HTMLElement && (t.isContentEditable || ['INPUT', 'TEXTAREA'].includes(t.tagName))

/** The Reference media library: import (dialog, paste, drop), rename, delete with a usage warning, thumbnail grid. */
export function MediaLibrary({ data, pick }: Props) {
  const [renaming, setRenaming] = useState<MediaEntry | undefined>()
  const [deleting, setDeleting] = useState<{ entry: MediaEntry; count: number } | undefined>()
  const [opened, setOpened] = useState<MediaEntry | undefined>()
  const { addFiles } = data
  const select = (added: MediaEntry[]) => {
    if (!pick || added.length === 0) return
    const next = new Set(pick.selected)
    for (const e of added) if (next.size < pick.room) next.add(e.id)
    pick.onChange(next)
  }
  const drop = useFileDrop((files) => void addFiles(files).then(select))

  // Pasting an image anywhere on this screen adds it (unless the user is typing in a field).
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const files = [...(e.clipboardData?.files ?? [])]
      if (files.length === 0 || isTyping(e.target)) return
      e.preventDefault()
      void addFiles(files).then(select)
    }
    document.addEventListener('paste', onPaste)
    return () => document.removeEventListener('paste', onPaste)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [addFiles, pick])

  const toggle = (id: string) => {
    if (!pick) return
    const next = new Set(pick.selected)
    if (next.has(id)) next.delete(id)
    else if (next.size < pick.room) next.add(id)
    pick.onChange(next)
  }
  return (
    <div {...drop.handlers} style={{ outline: drop.isOver ? '2px dashed currentColor' : 'none' }}>
      <Stack gap={3}>
        <Stack direction="horizontal" gap={2}>
          <Button
            label="Add images"
            variant="primary"
            onClick={() => void data.importFiles().then(select)}
          />
        </Stack>
        <Text type="supporting" size="sm">
          Choose files, paste or drop png, jpeg, webp or gif images (10 MB each).
        </Text>
        {data.problems.length > 0 && (
          <div role="alert" style={{ color: 'var(--color-text-error)' }}>
            {data.problems.map((p) => (
              <Text key={p} size="sm" color="inherit">
                {p}
              </Text>
            ))}
            <Button label="Dismiss" size="sm" variant="ghost" onClick={data.dismissProblems} />
          </div>
        )}
        <DataState
          state={screenState({
            isLoaded: data.isLoaded,
            error: data.error,
            count: data.entries.length,
          })}
          error={data.error}
          onRetry={() => void data.retry()}
          empty={{ title: 'Nothing here yet', description: mediaEmptyLabel, isCompact: true }}
        >
          <MediaGrid
            entries={data.entries}
            selected={pick?.selected}
            onToggle={toggle}
            onOpen={setOpened}
            onRename={setRenaming}
            onDelete={(entry) =>
              void data.usage(entry.id).then((count) => setDeleting({ entry, count }))
            }
          />
        </DataState>
      </Stack>
      {renaming && (
        <RenameEntryDialog
          initialName={renaming.name}
          onCancel={() => setRenaming(undefined)}
          onSave={async (name) => {
            await data.rename(renaming.id, name)
            setRenaming(undefined)
          }}
        />
      )}
      {deleting && (
        <DeleteEntryDialog
          name={deleting.entry.name}
          count={deleting.count}
          prompt={mediaDeletePrompt(deleting.entry.name, deleting.count)}
          onCancel={() => setDeleting(undefined)}
          onConfirm={async () => {
            await data.remove(deleting.entry.id)
            setDeleting(undefined)
          }}
        />
      )}
      <ImageLightbox image={opened && mediaView(opened)} onClose={() => setOpened(undefined)} />
    </div>
  )
}
