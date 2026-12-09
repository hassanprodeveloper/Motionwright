import { Drawer, DrawerHeader } from '@astryxdesign/core/Drawer'
import { ArtifactBody } from './ArtifactBody'
import type { ArtifactProps } from './ArtifactBody'

type Props = ArtifactProps & {
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
}

/** The artifact panel's narrow-window form: the same body in a slide-over. */
export function VersionDrawer({ isOpen, onOpenChange, ...body }: Props) {
  return (
    <Drawer isOpen={isOpen} onOpenChange={onOpenChange} label="Versions" width="32rem">
      <DrawerHeader title="Versions" onOpenChange={onOpenChange} hasDivider />
      <ArtifactBody {...body} />
    </Drawer>
  )
}
