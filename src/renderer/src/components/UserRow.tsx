import { ChatMessage, ChatMessageBubble, ChatMessageMetadata } from '@astryxdesign/core/Chat'
import { Text } from '@astryxdesign/core/Text'
import { Timestamp } from '@astryxdesign/core/Timestamp'
import { AttachmentThumbs } from './AttachmentThumbs'
import type { AttachmentView } from './AttachmentThumbs'

type Props = {
  text: string
  /** Epoch ms when known; no time is shown otherwise. */
  at?: number
  /** The status line under the newest message: "sent" until Claude answers, then "delivered". */
  status?: 'sent' | 'delivered'
  /** Images or library references sent with the message (shown above the text, like the template's tokens). */
  attachments?: readonly AttachmentView[]
  onOpenAttachment?: (attachment: AttachmentView) => void
}

/** A user message, right-aligned (spec 046): the template's `ChatMessage sender="user"` with its bubble and metadata. */
export function UserRow({ text, at, status, attachments, onOpenAttachment }: Props) {
  const hasMeta = at !== undefined || status !== undefined
  return (
    <ChatMessage sender="user">
      <AttachmentThumbs attachments={attachments} onOpen={onOpenAttachment} />
      {text && (
        <ChatMessageBubble
          metadata={
            hasMeta ? (
              <ChatMessageMetadata
                timestamp={
                  at !== undefined ? (
                    <Timestamp value={new Date(at).toISOString()} format="time" />
                  ) : undefined
                }
                status={status}
              />
            ) : undefined
          }
        >
          <div style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
            <Text>{text}</Text>
          </div>
        </ChatMessageBubble>
      )}
    </ChatMessage>
  )
}
