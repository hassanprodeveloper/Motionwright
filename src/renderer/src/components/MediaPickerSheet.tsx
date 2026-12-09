import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Drawer, DrawerHeader } from '@astryxdesign/core/Drawer'
import { Text } from '@astryxdesign/core/Text'
import { pickState } from '../lib/media-view'
import { useMedia } from '../lib/use-media'
import { MediaLibrary } from './MediaLibrary'

type Props = {
  isOpen: boolean
  onClose: () => void
  /** Images already waiting in the composer. */
  already: number
  onPick: (ids: string[]) => void
}

function Content({ already, onPick, onClose }: Omit<Props, 'isOpen'>) {
  const data = useMedia()
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const { room, label } = pickState(selected.size, already)
  return (
    <div style={{ display: 'grid', gap: 'var(--spacing-3)', padding: 'var(--spacing-4)' }}>
      <Text type="supporting" size="sm">
        {room === 0
          ? 'This message already has 5 images.'
          : `Pick up to ${String(room)} ${room === 1 ? 'image' : 'images'} to attach.`}
      </Text>
      <div>
        <Button
          label={label}
          variant="primary"
          isDisabled={selected.size === 0}
          onClick={() => {
            onPick([...selected])
            onClose()
          }}
        />
      </div>
      <MediaLibrary data={data} pick={{ room, selected, onChange: setSelected }} />
    </div>
  )
}

/** Reference media as a slide-over on top of the chat; the chat stays mounted underneath. */
export function MediaPickerSheet({ isOpen, onClose, already, onPick }: Props) {
  return (
    <Drawer
      isOpen={isOpen}
      onOpenChange={(open) => !open && onClose()}
      label="Reference media"
      width="32rem"
    >
      <DrawerHeader
        title="Reference media"
        onOpenChange={(open) => !open && onClose()}
        hasDivider
      />
      {isOpen && <Content already={already} onPick={onPick} onClose={onClose} />}
    </Drawer>
  )
}
