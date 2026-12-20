import type { ReactNode } from 'react'
import { Badge } from '@astryxdesign/core/Badge'
import { ChatMessage, ChatMessageBubble, ChatMessageMetadata } from '@astryxdesign/core/Chat'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { Timestamp } from '@astryxdesign/core/Timestamp'
import type { ChatBlock } from '@shared/chat-blocks'
import type { MessageStatus } from '../../lib/chat/message-status'
import { VoiceMentionPlay } from './VoiceMentionPlay'

type Props = { block: Extract<ChatBlock, { type: 'text' }>; status?: MessageStatus }

/** AC-1: a user message on the right with its time; the newest one carries Sent or Delivered. */
export function UserMessageRow({ block, status }: Props): ReactNode {
  const hasMeta = block.at !== undefined || status !== undefined
  return (
    <ChatMessage sender="user">
      <ChatMessageBubble
        metadata={
          hasMeta ? (
            <ChatMessageMetadata
              timestamp={
                block.at !== undefined ? (
                  <Timestamp value={new Date(block.at).toISOString()} format="time" />
                ) : undefined
              }
              status={status}
            />
          ) : undefined
        }
      >
        <div style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
          <Text>{block.text}</Text>
        </div>
        {(block.mentions?.length ?? 0) > 0 && (
          <Stack direction="horizontal" gap={1}>
            {block.mentions?.map((m) => (
              <Stack key={m.id} direction="horizontal" gap={1} vAlign="center">
                <Badge label={`@${m.name}`} variant="blue" />
                {m.kind === 'voice' && <VoiceMentionPlay mention={m} />}
              </Stack>
            ))}
          </Stack>
        )}
      </ChatMessageBubble>
    </ChatMessage>
  )
}
