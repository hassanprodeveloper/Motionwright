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

/** The Voices or Music list: preset voices with language and licence badges, then the user's own entries. */
export function AudioRows({ rows, previewUrl, onRename, onDelete }: Props) {
  return (
    <List hasDividers>
      {rows.map((r) =>
        r.entry ? (
          <ListItem
            key={r.id}
            label={r.name}
            description={durationLabel(r.entry.seconds)}
            endContent={
              <Stack direction="horizontal" gap={2} vAlign="center">
                <Badge label="Yours" variant="neutral" />
                <AudioPreview label={r.name} getUrl={() => previewUrl(r.id)} />
                <MoreMenu
                  label={`More options for ${r.name}`}
                  size="sm"
                  items={[
                    { label: 'Rename', onClick: () => r.entry && onRename(r.entry) },
                    { label: 'Delete', onClick: () => r.entry && onDelete(r.entry) },
                  ]}
                />
              </Stack>
            }
          />
        ) : (
          <ListItem
            key={r.id}
            label={r.name}
            description={r.license}
            endContent={
              <Stack direction="horizontal" gap={2} vAlign="center">
                {r.language && <Badge label={r.language} variant="neutral" />}
                <Badge label="Preset" variant="neutral" />
              </Stack>
            }
          />
        ),
      )}
    </List>
  )
}
