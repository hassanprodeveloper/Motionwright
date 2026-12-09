import { ChatComposer } from '@astryxdesign/core/Chat'
import { looksLikeBrief } from '../lib/brief-view'
import { composerView } from '../lib/chat-view'
import type { useChat } from '../lib/use-chat'
import { ApplyBriefChip } from './ApplyBriefChip'

type Props = {
  generationId: string
  chat: ReturnType<typeof useChat>
  draft: string
  onDraftChange: (value: string) => void
}

/** The prompt box: Enter sends, Shift+Enter adds a line, Send turns into Stop while Claude works. */
export function ChatComposerBar({ generationId, chat, draft, onDraftChange }: Props) {
  const view = composerView(chat.status, chat.isOpened, draft)
  const send = (text: string) => {
    if (!composerView(chat.status, chat.isOpened, text).canSend) return
    onDraftChange('')
    void chat.send({ kind: 'text', text: text.trim() })
  }
  return (
    <ChatComposer
      value={draft}
      onChange={onDraftChange}
      onSubmit={send}
      onStop={chat.cancel}
      isStopShown={view.isStopShown}
      isDisabled={view.isDisabled}
      placeholder={
        view.isStopShown ? 'Claude is working. Stop to send something else.' : 'Message Claude'
      }
      headerActions={
        looksLikeBrief(draft) ? (
          <ApplyBriefChip
            generationId={generationId}
            draft={draft}
            isBusy={chat.status === 'thinking'}
            onApplied={(message) => {
              onDraftChange('')
              void chat.send({ kind: 'text', text: message })
            }}
          />
        ) : undefined
      }
    />
  )
}
