import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { MediaEntry } from '@shared/media-library'
import { MEDIA_TYPE_LABELS } from '../lib/library-browse'
import type { MediaType } from '../lib/library-browse'
import { mediaEmptyLabel, mediaView } from '../lib/media-view'
import { screenState } from '../lib/screen-state'
import type { MediaLibraryData } from '../lib/use-media'
import { useFileDrop } from '../lib/use-file-drop'
import { useMediaBrowse } from '../lib/use-media-browse'
import { usePasteFiles } from '../lib/use-paste-files'
import { ImageLightbox } from './ImageLightbox'
import { LibraryToolbar } from './LibraryToolbar'
import { MediaDialogs } from './MediaDialogs'
import type { MediaDeleting } from './MediaDialogs'
import { MediaGrid } from './MediaGrid'
import { MediaProblems } from './MediaProblems'
import { MediaSelectionBar } from './MediaSelectionBar'
import { DataState } from './states/DataState'
import { EmptyState } from './states/EmptyState'

type Props = {
  data: MediaLibraryData
  /** Pick mode (chat attach): the parent owns the selection, limited to `room` images; no menus. */
  pick?: { room: number; selected: ReadonlySet<string>; onChange: (ids: Set<string>) => void }
}

/** The Reference media library on the `library` template: toolbar, card grid, selection and bulk delete. */
export function MediaLibrary({ data, pick }: Props) {
  const [own, setOwn] = useState<Set<string>>(new Set())
  const [renaming, setRenaming] = useState<MediaEntry | undefined>()
  const [deleting, setDeleting] = useState<MediaDeleting | undefined>()
  const [opened, setOpened] = useState<MediaEntry | undefined>()
  const browse = useMediaBrowse(data.entries)
  const { shown } = browse
  const selected = pick?.selected ?? own
  const setSelected = pick?.onChange ?? setOwn
  const room = pick?.room ?? Infinity

  const select = (added: MediaEntry[]) => {
    if (!pick || added.length === 0) return
    const next = new Set(pick.selected)
    for (const e of added) if (next.size < room) next.add(e.id)
    setSelected(next)
  }
  const toggle = (id: string) => {
    const next = new Set(selected)
    if (next.has(id)) next.delete(id)
    else if (next.size < room) next.add(id)
    setSelected(next)
  }
  const askDelete = (entries: MediaEntry[]) =>
    void Promise.all(entries.map((e) => data.usage(e.id))).then((counts) =>
      setDeleting({ entries, count: counts.reduce((a, b) => a + b, 0) }),
    )
  const addFiles = (files: File[]) => void data.addFiles(files).then(select)
  const drop = useFileDrop(addFiles)
  usePasteFiles(addFiles)

  return (
    <div {...drop.handlers} style={{ outline: drop.isOver ? '2px dashed currentColor' : 'none' }}>
      <Stack gap={4}>
        <LibraryToolbar
          query={browse.query}
          onQuery={browse.setQuery}
          placeholder="Search images by name or type"
          sort={browse.sort}
          onSort={browse.setSort}
          filter={{
            label: 'Filter by image type',
            value: browse.type,
            options: [
              { value: 'all', label: 'All' },
              ...browse.types.map((t) => ({ value: t, label: MEDIA_TYPE_LABELS[t] })),
            ],
          }}
          onFilter={(v) => browse.setType(v === 'all' ? 'all' : (v as MediaType))}
          actions={
            <Button
              label="Add images"
              variant={pick ? undefined : 'primary'}
              onClick={() => void data.importFiles().then(select)}
            />
          }
        />
        {!pick && (
          <Text type="supporting" size="sm">
            Choose files, paste or drop png, jpeg, webp or gif images (10 MB each).
          </Text>
        )}
        <MediaProblems problems={data.problems} onDismiss={data.dismissProblems} />
        <MediaSelectionBar
          count={selected.size}
          shown={Math.min(shown.length, room)}
          onSelectAll={() => setSelected(new Set(shown.slice(0, room).map((e) => e.id)))}
          onClear={() => setSelected(new Set())}
          onDelete={
            pick ? undefined : () => askDelete(data.entries.filter((e) => selected.has(e.id)))
          }
        />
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
          {shown.length === 0 ? (
            <EmptyState
              title="No results found"
              description="No image fits this search and filter."
              actions={<Button label="Clear search and filters" onClick={browse.clear} />}
              isCompact
            />
          ) : (
            <MediaGrid
              entries={shown}
              selected={selected}
              isCompact={pick !== undefined}
              onToggle={toggle}
              onOpen={pick ? undefined : setOpened}
              onRename={pick ? undefined : setRenaming}
              onDelete={pick ? undefined : (entry) => askDelete([entry])}
            />
          )}
        </DataState>
      </Stack>
      <MediaDialogs
        data={data}
        renaming={renaming}
        deleting={deleting}
        onClose={() => {
          setRenaming(undefined)
          setDeleting(undefined)
        }}
        onDeleted={(ids) => setSelected(new Set([...selected].filter((id) => !ids.includes(id))))}
      />
      <ImageLightbox image={opened && mediaView(opened)} onClose={() => setOpened(undefined)} />
    </div>
  )
}
