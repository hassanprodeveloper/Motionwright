import { useState } from 'react'
import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { List, ListItem } from '@astryxdesign/core/List'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { LibraryEntry, LibraryName } from '@shared/library'
import { addLabel, durationLabel, emptyLabel, plainReason } from '../lib/library-view'
import type { useLibrary } from '../lib/use-library'
import { AudioPreview } from './AudioPreview'
import { DeleteEntryDialog, RenameEntryDialog } from './LibraryDialogs'

type Props = { library: LibraryName; data: ReturnType<typeof useLibrary> }

/** One library: preset voices (when installed), then the user's own entries. Shared by the page and the slide-over. */
export function LibraryList({ library, data }: Props) {
  const [renaming, setRenaming] = useState<LibraryEntry | undefined>()
  const [deleting, setDeleting] = useState<{ entry: LibraryEntry; count: number } | undefined>()
  const [error, setError] = useState('')

  const add = async () => {
    setError('')
    try {
      await data.importFile()
    } catch (e) {
      setError(plainReason(e, 'Could not add the file.'))
    }
  }

  return (
    <Stack gap={3}>
      <Stack direction="horizontal" gap={2}>
        <Button label={addLabel(library)} variant="primary" onClick={() => void add()} />
      </Stack>
      {error && <Text type="supporting">{error}</Text>}
      {data.isLoaded && data.presets.length === 0 && data.entries.length === 0 && (
        <Text type="supporting">{emptyLabel(library)}</Text>
      )}
      <List hasDividers>
        {data.presets.map((p) => (
          <ListItem
            key={p.id}
            label={p.label}
            description={`${p.language}. ${p.license}`}
            endContent={<Badge label="Preset" variant="neutral" />}
          />
        ))}
        {data.entries.map((e) => (
          <ListItem
            key={e.id}
            label={e.name}
            description={durationLabel(e.seconds)}
            endContent={
              <Stack direction="horizontal" gap={1}>
                <AudioPreview label={e.name} getUrl={() => data.previewUrl(e.id)} />
                <Button label="Rename" size="sm" variant="ghost" onClick={() => setRenaming(e)} />
                <Button
                  label="Delete"
                  size="sm"
                  variant="ghost"
                  onClick={() =>
                    void data.usage(e.id).then((count) => setDeleting({ entry: e, count }))
                  }
                />
              </Stack>
            }
          />
        ))}
      </List>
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
