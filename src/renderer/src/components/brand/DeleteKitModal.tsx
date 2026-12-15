import type { ReactElement } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Text } from '@astryxdesign/core/Text'
import { AppModal } from '../AppModal'

type Props = {
  /** The kit asked about; null keeps the dialog closed. */
  kit: { id: string; name: string } | null
  onConfirm: (id: string) => void
  onCancel: () => void
}

/** "Delete this kit?" dialog shared by the grid cards and the detail page (`brand:delete` moves it to the trash). */
export function DeleteKitModal({ kit, onConfirm, onCancel }: Props): ReactElement {
  return (
    <AppModal
      isOpen={kit !== null}
      onClose={onCancel}
      title={`Delete “${kit?.name ?? ''}”?`}
      footer={
        <>
          <Button label="Delete" variant="destructive" onClick={() => kit && onConfirm(kit.id)} />
          <Button label="Cancel" variant="ghost" onClick={onCancel} />
        </>
      }
    >
      <Text>The kit moves to the trash. You can restore it from there.</Text>
    </AppModal>
  )
}
