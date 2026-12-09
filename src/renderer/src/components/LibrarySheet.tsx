import { Drawer, DrawerHeader } from '@astryxdesign/core/Drawer'
import type { LibraryEntry, LibraryName } from '@shared/library'
import { libraryTitle } from '../lib/library-view'
import { useLibrary } from '../lib/use-library'
import { LibraryList } from './LibraryList'

type Props = {
  /** The library to show; undefined keeps the sheet closed. */
  library: LibraryName | undefined
  onClose: () => void
  /** Called after an entry was added, so the chat can pick it. */
  onAdded: (library: LibraryName, entry: LibraryEntry) => void
}

function Content({ library, onClose, onAdded }: Props & { library: LibraryName }) {
  const data = useLibrary(library)
  const withPick = {
    ...data,
    importFile: async () => {
      const entry = await data.importFile()
      if (entry) {
        onAdded(library, entry)
        onClose()
      }
      return entry
    },
  }
  return <LibraryList library={library} data={withPick} />
}

/** The library as a slide-over on top of the chat; the chat stays mounted underneath (spec 008). */
export function LibrarySheet(props: Props) {
  const { library, onClose } = props
  return (
    <Drawer
      isOpen={library !== undefined}
      onOpenChange={(open) => !open && onClose()}
      label={library ? libraryTitle(library) : 'Library'}
      width="32rem"
    >
      <DrawerHeader
        title={library ? libraryTitle(library) : 'Library'}
        onOpenChange={(open) => !open && onClose()}
        hasDivider
      />
      {library && <Content {...props} library={library} />}
    </Drawer>
  )
}
