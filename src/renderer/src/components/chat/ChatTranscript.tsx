import type { ReactNode } from 'react'
import { ChatMessageList } from '@astryxdesign/core/Chat'
import type { ChatBlock } from '@shared/chat-blocks'
import type { OutputDetail } from '@shared/assets/gallery'
import { Text } from '@astryxdesign/core/Text'
import { newestUserStatus } from '../../lib/chat/message-status'
import { ChatBlockView, type BlockRenderers, type BlockViewProps } from './ChatBlockView'
import type { ChatActions } from './ChatView'

type Props = {
  blocks: ChatBlock[]
  isRunning: boolean
  outputs?: Readonly<Record<string, OutputDetail | null | undefined>>
} & BlockRenderers &
  Pick<ChatActions, 'onSend' | 'onRetry' | 'onCancelWait'> &
  Pick<BlockViewProps, 'onOpenOutput' | 'onOpenQuestions'>

/** AC-40: one ChatBlockView per block in order; `turn` blocks show as "Worked for <n>s". */
export function ChatTranscript({ blocks, isRunning, ...rest }: Props): ReactNode {
  const newest = newestUserStatus(blocks, isRunning)
  return (
    <ChatMessageList
      isStreaming={isRunning}
      gap={3}
      emptyState={<Text type="supporting">Say what you want to make.</Text>}
    >
      {blocks.map((block, i) => (
        <ChatBlockView
          key={block.id}
          block={block}
          isLast={i === blocks.length - 1}
          userStatus={newest?.id === block.id ? newest.status : undefined}
          {...rest}
        />
      ))}
    </ChatMessageList>
  )
}
