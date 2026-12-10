import { useState } from 'react'
import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { List, ListItem } from '@astryxdesign/core/List'
import { MoreMenu } from '@astryxdesign/core/MoreMenu'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { VoiceUpload } from '@shared/ipc/contract-voices'
import { durationLabel } from '../lib/library-view'
import { MY_VOICES_EMPTY } from '../lib/own-voice-form'
import type { OwnVoicesApi } from '../lib/use-own-voices'
import { AddVoiceDrawer } from './AddVoiceDrawer'
import { AudioPreview } from './AudioPreview'
import { DeleteEntryDialog, RenameEntryDialog } from './LibraryDialogs'

/** "My voices" on the Library's Voices tab: add, play, rename and delete the user's own voices. */
export function OwnVoicesSection({ voices }: { voices: OwnVoicesApi }) {
  const [adding, setAdding] = useState(false)
  const [renaming, setRenaming] = useState<VoiceUpload | undefined>()
  const [deleting, setDeleting] = useState<{ voice: VoiceUpload; count: number } | undefined>()
  return (
    <Stack gap={3}>
      <Stack direction="horizontal" gap={2} vAlign="center" hAlign="between">
        <Heading level={2}>My voices</Heading>
        <Button label="Add voice" variant="primary" onClick={() => setAdding(true)} />
      </Stack>
      {voices.uploads.length === 0 ? (
        <Text type="supporting">{MY_VOICES_EMPTY}</Text>
      ) : (
        <List hasDividers>
          {voices.uploads.map((v) => (
            <ListItem
              key={v.id}
              label={v.name}
              description={durationLabel(v.seconds)}
              endContent={
                <Stack direction="horizontal" gap={2} vAlign="center">
                  <Badge label="My voice" variant="neutral" />
                  <AudioPreview label={v.name} getUrl={() => voices.previewUrl(v.id)} />
                  <MoreMenu
                    label={`More options for ${v.name}`}
                    size="sm"
                    items={[
                      { label: 'Rename', onClick: () => setRenaming(v) },
                      {
                        label: 'Delete',
                        onClick: () =>
                          void voices.usage(v.id).then((count) => setDeleting({ voice: v, count })),
                      },
                    ]}
                  />
                </Stack>
              }
            />
          ))}
        </List>
      )}
      <AddVoiceDrawer isOpen={adding} onClose={() => setAdding(false)} voices={voices} />
      {renaming && (
        <RenameEntryDialog
          initialName={renaming.name}
          onCancel={() => setRenaming(undefined)}
          onSave={async (name) => {
            await voices.rename(renaming.id, name)
            setRenaming(undefined)
          }}
        />
      )}
      {deleting && (
        <DeleteEntryDialog
          name={deleting.voice.name}
          count={deleting.count}
          onCancel={() => setDeleting(undefined)}
          onConfirm={async () => {
            await voices.remove(deleting.voice.id)
            setDeleting(undefined)
          }}
        />
      )}
    </Stack>
  )
}
