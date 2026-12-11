import type { ReactNode } from 'react'
import { ChatSystemMessage } from '@astryxdesign/core/Chat'
import { Stack } from '@astryxdesign/core/Stack'

type Props = { text: string; children?: ReactNode }

/** AC-2: a harness note or notice as a small centred line; `children` is its action (Cancel, Undo). */
export function NoticeRow({ text, children }: Props): ReactNode {
  return (
    <ChatSystemMessage>
      <Stack direction="horizontal" gap={2} vAlign="center" justify="center">
        <span>{text}</span>
        {children}
      </Stack>
    </ChatSystemMessage>
  )
}
