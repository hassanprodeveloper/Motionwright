import type { ReactNode } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Stack } from '@astryxdesign/core/Stack'
import { StatusDot } from '@astryxdesign/core/StatusDot'
import { Text } from '@astryxdesign/core/Text'
import { MAX_TABS } from '@shared/sessions'
import type { TabItem } from '../../lib/sessions/tab-strip'
import { AppModal } from '../AppModal'

type Props = {
  isOpen: boolean
  items: TabItem[]
  onChoose: (closeId: string) => void
  onCancel: () => void
}

/** AC-36: "Close a tab to open this chat" listing every open tab's title as a choice, plus Cancel. */
export function TabLimitDialog({ isOpen, items, onChoose, onCancel }: Props): ReactNode {
  return (
    <AppModal
      isOpen={isOpen}
      onClose={onCancel}
      title="Close a tab to open this chat"
      footer={<Button label="Cancel" variant="ghost" onClick={onCancel} />}
    >
      <Stack gap={2}>
        <Text type="supporting">{`At most ${MAX_TABS} chats can be open. Pick one to close; it stays in the sidebar.`}</Text>
        {items.map((item) => (
          <Stack key={item.id} direction="horizontal" gap={2} align="center">
            <StatusDot variant={item.status.variant} label={item.status.label} />
            <Button label={item.title} variant="secondary" onClick={() => onChoose(item.id)} />
          </Stack>
        ))}
      </Stack>
    </AppModal>
  )
}
