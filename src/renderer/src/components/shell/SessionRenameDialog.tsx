import type { ReactNode } from 'react'
import { notImplemented } from '../../lib/sessions/not-implemented'

type Props = {
  isOpen: boolean
  title: string
  onSave: (title: string) => void
  onClose: () => void
}

/** AC-34: a dialog with the current title in a text field; Save is disabled for a blank title. */
export function SessionRenameDialog(props: Props): ReactNode {
  return notImplemented(`SessionRenameDialog(${props.title})`)
}
