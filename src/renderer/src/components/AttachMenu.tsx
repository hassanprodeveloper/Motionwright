import { DropdownMenu } from '@astryxdesign/core/DropdownMenu'
import { Icon } from '@astryxdesign/core/Icon'
import { IconButton } from '@astryxdesign/core/IconButton'
import { NEW_ICON } from './NavIcons'

type Props = {
  isDisabled?: boolean
  onUpload: () => void
  /** Absent when there is no library to pick from. */
  onFromLibrary?: () => void
}

/** The attach (+) button of the composer: pick from the computer or from the Reference media library. */
export function AttachMenu({ isDisabled, onUpload, onFromLibrary }: Props) {
  return (
    <DropdownMenu
      placement="above"
      renderTrigger={(props) => (
        <IconButton
          {...props}
          label="Attach images"
          size="sm"
          variant="ghost"
          isDisabled={isDisabled}
          icon={<Icon icon={NEW_ICON} />}
        />
      )}
      items={[
        { id: 'upload', label: 'Upload from computer', onClick: onUpload },
        ...(onFromLibrary
          ? [{ id: 'library', label: 'From library', onClick: onFromLibrary }]
          : []),
      ]}
    />
  )
}
