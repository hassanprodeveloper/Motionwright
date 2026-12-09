import { useState } from 'react'
import type { ReactNode } from 'react'
import { ChatLayout, ChatMessageList, ChatSystemMessage } from '@astryxdesign/core/Chat'
import { attachmentViews } from '../lib/attach-view'
import { settleBlocks, userMessageNote } from '../lib/chat-view'
import type { useChat } from '../lib/use-chat'
import { turnRows } from '../lib/turn-view'
import type { BlockHandlers } from './blocks/BlockView'
import type { AttachmentView } from './AttachmentThumbs'
import { ImageLightbox } from './ImageLightbox'
import { TurnView } from './TurnView'
import { UserRow } from './UserRow'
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
  onOpenArtifact?: (versionId: string) => void
  onNavigate: (target: 'voices' | 'music' | 'brand-kit') => void
  empty?: { title: string; description: string }
  logo?: BlockHandlers['logo']
}

/** What stands in for the conversation until there is one. */
function placeholder(chat: Props['chat'], empty: Props['empty']): ReactNode {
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
      title={empty?.title ?? 'Describe what you want to make'}
      description={
        empty?.description ?? 'Write a message below. Claude will plan it with you, then build it.'
      }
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
  onOpenArtifact,
  onNavigate,
  empty,
  logo,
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
    cancelVoiceover: chat.cancelVoiceover,
    retryRender: chat.retryRender,
    onTurnOffResearch,
    onOpenArtifact,
    onNavigate,
    logo,
  }
  return (
    <>
      <ChatLayout
        density="spacious"
        style={{ height: '100%' }}
        composer={composer}
        emptyState={hasRows ? undefined : placeholder(chat, empty)}
      >
        {hasRows && (
          <ChatMessageList isStreaming={isWorking}>
            {rows.map((row) =>
              row.kind === 'user' ? (
                <UserRow
                  key={row.block.id}
                  text={row.block.type === 'text' ? row.block.text : ''}
                  at={row.block.at}
                  status={userMessageNote(blocks, row.index, chat.status)}
                  attachments={
                    row.block.type === 'text'
                      ? attachmentViews(id, row.block.attachments)
                      : undefined
                  }
                  onOpenAttachment={setOpened}
                />
              ) : row.kind === 'notice' ? (
                <ChatSystemMessage key={row.block.id}>
                  {row.block.type === 'version-note' ? row.block.text : ''}
                </ChatSystemMessage>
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
