import type { ReactNode } from 'react'
import { notImplemented } from '../../lib/sessions/not-implemented'

type Props = {
  isOpen: boolean
  title: string
  isWorking: boolean
  onConfirm: () => void
  onClose: () => void
}

/**
 * AC-34: "Delete “<title>”?" with "Its chat and outputs are deleted." and, when `isWorking`,
 * "The agent and its jobs in this chat are stopped first."
 */
export function SessionDeleteDialog(props: Props): ReactNode {
  return notImplemented(`SessionDeleteDialog(${props.title})`)
}
