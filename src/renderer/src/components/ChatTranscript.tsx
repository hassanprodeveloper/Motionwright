import type { ReactNode } from 'react'
import { Avatar } from '@astryxdesign/core/Avatar'
import {
  ChatLayout,
  ChatMessage,
  ChatMessageBubble,
  ChatMessageList,
} from '@astryxdesign/core/Chat'
import { isLiveTail, userMessageNote } from '../lib/chat-view'
import type { useChat } from '../lib/use-chat'
import { BlockView } from './blocks/BlockView'
import { ChatRow } from './ChatRow'
import { EmptyState } from './states/EmptyState'
import { ErrorState } from './states/ErrorState'
import { GeneratingState } from './states/GeneratingState'
import { LoadingState } from './states/LoadingState'

type Props = {
  id: string
  chat: ReturnType<typeof useChat>
  /** The composer, docked at the bottom of the transcript area. */
  composer: ReactNode
  currentVersionId?: string
  onTurnOffResearch: () => void
  onNavigate: (target: 'voices' | 'music' | 'brand-kit') => void
}

/** What stands in for the conversation until there is one. */
function placeholder(chat: Props['chat']): ReactNode {
  if (chat.openError)
    return (
      <ErrorState
        title="Could not open this chat"
        message={chat.openError}
        onRetry={() => void chat.reopen()}
      />
    )
  if (!chat.isOpened) return <LoadingState rows={3} />
  return (
    <EmptyState
      title="Describe what you want to make"
      description="Write a message below. Claude will plan it with you, then build it."
      isCompact
    />
  )
}

/** The conversation: anchored to the newest message, with the composer docked beneath it. */
export function ChatTranscript({
  id,
  chat,
  composer,
  currentVersionId,
  onTurnOffResearch,
  onNavigate,
}: Props) {
  const isThinking = chat.status === 'thinking'
  const hasRows = chat.isOpened && (chat.blocks.length > 0 || isThinking)
  return (
    <ChatLayout composer={composer} emptyState={hasRows ? undefined : placeholder(chat)}>
      {hasRows && (
        <ChatMessageList isStreaming={isThinking}>
          {chat.blocks.map((b, i) => {
            const prev = chat.blocks[i - 1]
            const isUser = (x?: typeof b) => x?.type === 'text' && x.role === 'user'
            return (
              <ChatRow
                key={b.id}
                block={b}
                isRunStart={!prev || isUser(prev)}
                note={userMessageNote(chat.blocks, i, chat.status)}
                isStreaming={isThinking && i === chat.blocks.length - 1}
              >
                <BlockView
                  block={b}
                  generationId={id}
                  currentVersionId={currentVersionId}
                  send={(m) => void chat.send(m)}
                  retry={chat.retry}
                  cancelRender={chat.cancelRender}
                  retryRender={chat.retryRender}
                  onTurnOffResearch={onTurnOffResearch}
                  onNavigate={onNavigate}
                />
              </ChatRow>
            )
          })}
          {isThinking && !isLiveTail(chat.blocks) && (
            <ChatMessage
              sender="assistant"
              avatar={<Avatar name="Claude" size="sm" tooltip={false} />}
            >
              <ChatMessageBubble variant="ghost">
                <GeneratingState label="Claude is working…" />
              </ChatMessageBubble>
            </ChatMessage>
          )}
        </ChatMessageList>
      )}
    </ChatLayout>
  )
}
