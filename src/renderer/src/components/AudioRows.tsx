import { Badge } from '@astryxdesign/core/Badge'
import { List, ListItem } from '@astryxdesign/core/List'
import { MoreMenu } from '@astryxdesign/core/MoreMenu'
import { Stack } from '@astryxdesign/core/Stack'
import type { LibraryEntry } from '@shared/library'
import type { AudioRow } from '../lib/library-audio-view'
import { durationLabel } from '../lib/library-view'
import { AudioPreview } from './AudioPreview'

type Props = {
  rows: readonly AudioRow[]
  previewUrl: (id: string) => Promise<string | null>
  onRename: (entry: LibraryEntry) => void
  onDelete: (entry: LibraryEntry) => void
}

/** The Voices or Music list: the user's own entries. */
export function AudioRows({ rows, previewUrl, onRename, onDelete }: Props) {
  return (
    <List hasDividers>
      {rows.map((r) => (
        <ListItem
          key={r.id}
          label={r.name}
          description={durationLabel(r.seconds)}
          endContent={
            <Stack direction="horizontal" gap={2} vAlign="center">
              <Badge label="Yours" variant="neutral" />
              <AudioPreview label={r.name} getUrl={() => previewUrl(r.id)} />
              <MoreMenu
                label={`More options for ${r.name}`}
                size="sm"
                items={[
                  { label: 'Rename', onClick: () => onRename(r.entry) },
                  { label: 'Delete', onClick: () => onDelete(r.entry) },
                ]}
              />
            </Stack>
          }
        />
      ))}
    </List>
  )
}
