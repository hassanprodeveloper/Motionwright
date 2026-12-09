import type { ReactNode } from 'react'
import { Avatar } from '@astryxdesign/core/Avatar'
import { ChatMessage, ChatMessageBubble } from '@astryxdesign/core/Chat'
import { Markdown } from '@astryxdesign/core/Markdown'
import { Text } from '@astryxdesign/core/Text'
import type { MessageBlock } from '@shared/blocks'
import { AttachmentThumbs } from './AttachmentThumbs'
import type { AttachmentView } from './AttachmentThumbs'

type Props = {
  block: MessageBlock
  /** First message of an assistant run: shows the avatar and name. */
  isRunStart: boolean
  /** Small line under a user bubble, e.g. "Sent" while Claude has not answered yet. */
  note?: string
  /** Images or library references sent with a user message (shown as thumbnails above the text). */
  attachments?: readonly AttachmentView[]
  /** Opens an attached image large. */
  onOpenAttachment?: (attachment: AttachmentView) => void
  /** The card or control for any block that is not plain text. */
  children: ReactNode
}

const plain = { whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' } as const

/** Claude's avatar column; kept as an empty slot for follow-up messages so cards line up. */
const avatar = (isRunStart: boolean) =>
  isRunStart ? (
    <Avatar name="Claude" size="sm" tooltip={false} />
  ) : (
    <div style={{ width: 'var(--spacing-6)' }} aria-hidden />
  )

/** One transcript row: a user bubble on the right, or an assistant message (text bubble or card) on the left. */
export function ChatRow({
  block,
  isRunStart,
  note,
  attachments,
  onOpenAttachment,
  children,
}: Props) {
  if (block.type === 'text' && block.role === 'user')
    return (
      <div className="mw-user-row">
        <ChatMessage sender="assistant">
          <ChatMessageBubble metadata={note}>
            <div style={{ display: 'grid', gap: 'var(--spacing-2)' }}>
              <AttachmentThumbs attachments={attachments} onOpen={onOpenAttachment} />
              {block.text && (
                <div style={plain}>
                  <Text>{block.text}</Text>
                </div>
              )}
            </div>
          </ChatMessageBubble>
        </ChatMessage>
      </div>
    )
  if (block.type === 'text' && block.text === '') return null // streaming has not produced text yet
  return (
    <ChatMessage
      sender="assistant"
      avatar={avatar(isRunStart)}
      name={isRunStart ? 'Claude' : undefined}
    >
      {block.type === 'text' ? (
        <ChatMessageBubble variant="ghost">
          <Markdown isStreaming={block.streaming} onLinkClick={() => false}>
            {block.text}
          </Markdown>
        </ChatMessageBubble>
      ) : (
        <ChatMessageBubble variant="ghost" width="100%">
          {children}
        </ChatMessageBubble>
      )}
    </ChatMessage>
  )
}
