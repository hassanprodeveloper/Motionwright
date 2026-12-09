import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { LibraryEntry, LibraryName } from '@shared/library'
import { AUDIO_KIND_LABELS } from '../lib/library-audio-view'
import type { AudioKind } from '../lib/library-audio-view'
import { addLabel, emptyLabel, plainReason } from '../lib/library-view'
import { screenState } from '../lib/screen-state'
import { useAudioBrowse } from '../lib/use-audio-browse'
import type { useLibrary } from '../lib/use-library'
import { AudioRows } from './AudioRows'
import { DeleteEntryDialog, RenameEntryDialog } from './LibraryDialogs'
import { LibraryToolbar } from './LibraryToolbar'
import { DataState } from './states/DataState'
import { EmptyState } from './states/EmptyState'

type Props = { library: LibraryName; data: ReturnType<typeof useLibrary> }

/** One library on the `library` template's toolbar: search, filter, sort, then the rows. Shared by the page and the slide-over. */
export function LibraryList({ library, data }: Props) {
  const [renaming, setRenaming] = useState<LibraryEntry | undefined>()
  const [deleting, setDeleting] = useState<{ entry: LibraryEntry; count: number } | undefined>()
  const [error, setError] = useState('')
  const browse = useAudioBrowse(data)

  const add = async () => {
    setError('')
    try {
      await data.importFile()
    } catch (e) {
      setError(plainReason(e, 'Could not add the file.'))
    }
  }

  return (
    <Stack gap={4}>
      <LibraryToolbar
        query={browse.query}
        onQuery={browse.setQuery}
        placeholder={
          library === 'voices'
            ? 'Search voices by name, language or licence'
            : 'Search tracks by name'
        }
        sort={browse.sort}
        onSort={browse.setSort}
        filter={{
          label: 'Filter by source',
          value: browse.kind,
          options: [
            { value: 'all', label: 'All' },
            ...browse.kinds.map((k) => ({ value: k, label: AUDIO_KIND_LABELS[k] })),
          ],
        }}
        onFilter={(v) => browse.setKind(v === 'all' ? 'all' : (v as AudioKind))}
        actions={<Button label={addLabel(library)} variant="primary" onClick={() => void add()} />}
      />
      {error && <Text type="supporting">{error}</Text>}
      <DataState
        state={screenState({ isLoaded: data.isLoaded, error: data.error, count: browse.total })}
        error={data.error}
        onRetry={() => void data.retry()}
        empty={{ title: 'Nothing here yet', description: emptyLabel(library), isCompact: true }}
      >
        {browse.shown.length === 0 ? (
          <EmptyState
            title="No results found"
            description="Nothing in this library fits this search and filter."
            actions={<Button label="Clear search and filters" onClick={browse.clear} />}
            isCompact
          />
        ) : (
          <AudioRows
            rows={browse.shown}
            previewUrl={data.previewUrl}
            onRename={setRenaming}
            onDelete={(entry) =>
              void data.usage(entry.id).then((count) => setDeleting({ entry, count }))
            }
          />
        )}
      </DataState>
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
          onCancel={() => setDeleting(undefined)}
          onConfirm={async () => {
            await data.remove(deleting.entry.id)
            setDeleting(undefined)
          }}
        />
      )}
    </Stack>
  )
}
