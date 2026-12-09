import { Stack } from '@astryxdesign/core/Stack'
import type { useChat } from '../lib/use-chat'
import { BlockView } from './blocks/BlockView'
import { EmptyState } from './states/EmptyState'
import { ErrorState } from './states/ErrorState'
import { GeneratingState } from './states/GeneratingState'
import { LoadingState } from './states/LoadingState'

type Props = {
  id: string
  chat: ReturnType<typeof useChat>
  currentVersionId?: string
  onTurnOffResearch: () => void
  onNavigate: (target: 'voices' | 'music' | 'brand-kit') => void
}

/** The conversation: loading, error and empty states, every block, and the working indicator. */
export function ChatTranscript({
  id,
  chat,
  currentVersionId,
  onTurnOffResearch,
  onNavigate,
}: Props) {
  return (
    <Stack gap={3}>
      {chat.openError && (
        <ErrorState
          title="Could not open this chat"
          message={chat.openError}
          onRetry={() => void chat.reopen()}
        />
      )}
      {!chat.isOpened && !chat.openError && <LoadingState rows={3} />}
      {chat.isOpened && chat.blocks.length === 0 && chat.status !== 'thinking' && (
        <EmptyState
          title="Describe what you want to make"
          description="Write a message below. Claude will plan it with you, then build it."
          isCompact
        />
      )}
      {chat.blocks.map((b) => (
        <BlockView
          key={b.id}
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
      ))}
      {chat.status === 'thinking' && (
        <GeneratingState label="Claude is working on it…" detail="You can cancel at any time." />
      )}
    </Stack>
  )
}
