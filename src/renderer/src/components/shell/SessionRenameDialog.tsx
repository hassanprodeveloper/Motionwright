import { useState, type ReactNode } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { TextInput } from '@astryxdesign/core/TextInput'
import { SESSION_TITLE_MAX } from '@shared/sessions'
import { AppModal } from '../AppModal'

type Props = {
  isOpen: boolean
  title: string
  onSave: (title: string) => void
  onClose: () => void
}

/** The dialog body; remounted (keyed) on each open so the field starts at the current title. */
function RenameForm({ isOpen, title, onSave, onClose }: Props): ReactNode {
  const [value, setValue] = useState(title)
  const clean = value.trim()
  const canSave = clean.length > 0 && clean.length <= SESSION_TITLE_MAX
  return (
    <AppModal
      isOpen={isOpen}
      onClose={onClose}
      title="Rename chat"
      footer={
        <>
          <Button
            label="Save"
            variant="primary"
            isDisabled={!canSave}
            onClick={() => onSave(clean)}
          />
          <Button label="Cancel" variant="ghost" onClick={onClose} />
        </>
      }
    >
      <TextInput label="Title" value={value} onChange={(v) => setValue(v)} />
    </AppModal>
  )
}

/** AC-34: a dialog with the current title in a text field; Save is disabled for a blank title. */
export function SessionRenameDialog(props: Props): ReactNode {
  return <RenameForm key={`${props.isOpen}:${props.title}`} {...props} />
}
