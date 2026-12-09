import { useState } from 'react'
import type { ReactNode } from 'react'
import { ChatLayout, ChatMessageList } from '@astryxdesign/core/Chat'
import { attachmentViews } from '../lib/attach-view'
import { settleBlocks, userMessageNote } from '../lib/chat-view'
import type { useChat } from '../lib/use-chat'
import { turnRows } from '../lib/turn-view'
import { BlockView } from './blocks/BlockView'
import type { BlockHandlers } from './blocks/BlockView'
import type { AttachmentView } from './AttachmentThumbs'
import { ChatRow } from './ChatRow'
import { ImageLightbox } from './ImageLightbox'
import { TurnView } from './TurnView'
import { EmptyState } from './states/EmptyState'
import { ErrorState } from './states/ErrorState'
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
  const [opened, setOpened] = useState<AttachmentView | undefined>()
  const isWorking = chat.status === 'thinking'
  const blocks = settleBlocks(chat.blocks, isWorking)
  const rows = turnRows(blocks, isWorking)
  const hasRows = chat.isOpened && rows.length > 0
  const handlers: BlockHandlers = {
    generationId: id,
    currentVersionId,
    send: (m) => void chat.send(m),
    retry: chat.retry,
    cancelRender: chat.cancelRender,
    retryRender: chat.retryRender,
    onTurnOffResearch,
    onNavigate,
  }
  return (
    <>
      <ChatLayout composer={composer} emptyState={hasRows ? undefined : placeholder(chat)}>
        {hasRows && (
          <ChatMessageList isStreaming={isWorking}>
            {rows.map((row) =>
              row.kind === 'user' ? (
                <ChatRow
                  key={row.block.id}
                  block={row.block}
                  isRunStart
                  note={userMessageNote(blocks, row.index, chat.status)}
                  attachments={
                    row.block.type === 'text'
                      ? attachmentViews(id, row.block.attachments)
                      : undefined
                  }
                  onOpenAttachment={setOpened}
                >
                  <BlockView block={row.block} {...handlers} />
                </ChatRow>
              ) : (
                <TurnView
                  key={`turn-${row.turn.startIndex}`}
                  turn={row.turn}
                  clock={chat.turn}
                  activity={chat.activity}
                  handlers={handlers}
                />
              ),
            )}
          </ChatMessageList>
        )}
      </ChatLayout>
      <ImageLightbox image={opened} onClose={() => setOpened(undefined)} />
    </>
  )
}
