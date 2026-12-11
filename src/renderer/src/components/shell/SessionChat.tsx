import { useState, type ReactNode } from 'react'
import { Banner } from '@astryxdesign/core/Banner'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { Element } from '@shared/elements'
import type { SessionStatus } from '@shared/sessions'
import type { ComposerDraft } from '../../lib/chat/composer'
import { useSessionChat } from '../../lib/chat/use-session-chat'
import { ChatSessionContext } from '../../lib/chat/session-context'
import { ChatView, EMPTY_DRAFT } from '../chat/ChatView'
import { ChatMemoryToggle } from '../memory/ChatMemoryToggle'
import { PauseButton } from '../chat/PauseButton'

type Props = { sessionId: string; status: SessionStatus; elements: readonly Element[] }

/** The active tab's chat: `useSessionChat` feeding ChatView, with its own draft (spec 050 P1-20). */
export function SessionChat({ sessionId, status, elements }: Props): ReactNode {
  const chat = useSessionChat(sessionId, status)
  const [draft, setDraft] = useState<ComposerDraft>(EMPTY_DRAFT)
  return (
    <ChatSessionContext value={sessionId}>
      <Stack gap={3} height="100%">
        <ChatMemoryToggle sessionId={sessionId} />
        <PauseButton
          status={chat.state?.status ?? status}
          onPause={chat.pause}
          onContinue={chat.continueWork}
        />
        {chat.error && (
          <Banner status="error" title={chat.error} onDismiss={chat.clearError} isDismissable />
        )}
        {chat.state ? (
          <ChatView
            state={chat.state}
            draft={draft}
            onDraftChange={setDraft}
            elements={elements}
            outputs={chat.outputs}
            onSend={chat.send}
            onCancel={chat.cancel}
            onCancelQueued={chat.cancelQueued}
            onRetry={chat.retry}
            onCancelWait={chat.cancelWait}
          />
        ) : (
          !chat.error && <Text type="supporting">Opening the chat…</Text>
        )}
      </Stack>
    </ChatSessionContext>
  )
}
