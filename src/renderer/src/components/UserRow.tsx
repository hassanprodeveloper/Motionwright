import { ChatMessage, ChatMessageBubble, ChatMessageMetadata } from '@astryxdesign/core/Chat'
import { Text } from '@astryxdesign/core/Text'
import { Timestamp } from '@astryxdesign/core/Timestamp'
import { AttachmentThumbs } from './AttachmentThumbs'
import type { AttachmentView } from './AttachmentThumbs'

type Props = {
  text: string
  /** Epoch ms when known; no time is shown otherwise. */
  at?: number
  /** "Sent" while Claude has not answered yet. */
  isSent?: boolean
  /** Images or library references sent with the message (shown above the text, like the template's tokens). */
  attachments?: readonly AttachmentView[]
  onOpenAttachment?: (attachment: AttachmentView) => void
}

/**
 * The owner keeps user messages on the left of the centred column (spec 025). The template's own
 * user message sits on the right, so the row is sized to its content and laid out start to end
 * through `style`, not through CSS selectors.
 */
const leftOfColumn = { width: 'fit-content', maxWidth: '100%', flexDirection: 'row' } as const

/** A user message: the template's `ChatMessage sender="user"` with its bubble and metadata. */
export function UserRow({ text, at, isSent, attachments, onOpenAttachment }: Props) {
  const hasMeta = at !== undefined || isSent
  return (
    <ChatMessage sender="user" style={leftOfColumn}>
      <AttachmentThumbs attachments={attachments} onOpen={onOpenAttachment} />
      {text && (
        <ChatMessageBubble
          width="fit-content"
          style={{ maxWidth: '100%' }}
          metadata={
            hasMeta ? (
              <ChatMessageMetadata
                timestamp={
                  at !== undefined ? (
                    <Timestamp value={new Date(at).toISOString()} format="time" />
                  ) : undefined
                }
                status={isSent ? 'sent' : undefined}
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
