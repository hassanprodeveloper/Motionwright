import type { ReactNode } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { AppModal } from '../AppModal'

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
export function SessionDeleteDialog({
  isOpen,
  title,
  isWorking,
  onConfirm,
  onClose,
}: Props): ReactNode {
  return (
    <AppModal
      isOpen={isOpen}
      onClose={onClose}
      title={`Delete “${title}”?`}
      footer={
        <>
          <Button label="Delete" variant="destructive" onClick={onConfirm} />
          <Button label="Cancel" variant="ghost" onClick={onClose} />
        </>
      }
    >
      <Stack gap={2}>
        <Text>Its chat and outputs are deleted. You can restore it from the trash.</Text>
        {isWorking && <Text>The agent and its jobs in this chat are stopped first.</Text>}
      </Stack>
    </AppModal>
  )
}
