import { Button } from '@astryxdesign/core/Button'
import { ChatComposer, ChatComposerDrawer } from '@astryxdesign/core/Chat'
import { Icon } from '@astryxdesign/core/Icon'
import { Text } from '@astryxdesign/core/Text'
import { looksLikeBrief } from '../lib/brief-view'
import { composerView } from '../lib/chat-view'
import { runningItems } from '../lib/running-view'
import type { useChat } from '../lib/use-chat'
import { ApplyBriefChip } from './ApplyBriefChip'
import { AttachmentChips } from './AttachmentChips'
import type { AttachmentView } from './AttachmentThumbs'
import { QueuedCards } from './QueuedCards'
import { RunningPill } from './RunningPill'

type Props = {
  generationId: string
  chat: ReturnType<typeof useChat>
  draft: string
  onDraftChange: (value: string) => void
  /** The line under the box: what this chat makes and how. */
  contextParts?: string[]
  /** Files waiting to be sent with the message (shown as removable chips). Nothing adds them yet. */
  attachments?: readonly AttachmentView[]
  onRemoveAttachment?: (id: string) => void
}

/** The prompt box. It never locks: while Claude works a message waits as a queued card above it. */
export function ChatComposerBar({
  generationId,
  chat,
  draft,
  onDraftChange,
  contextParts = [],
  attachments = [],
  onRemoveAttachment,
}: Props) {
  const view = composerView(chat.status, chat.isOpened, draft)
  const send = (text: string) => {
    if (!composerView(chat.status, chat.isOpened, text).canSend) return
    onDraftChange('')
    void chat.submit(text)
  }
  // Edit and Send now take the message back first, then reuse its text (it is gone from the queue if delivered).
  const take = async (id: string) => {
    const item = chat.queue.find((i) => i.id === id)
    if (item) await chat.cancelQueued(id)
    return item
  }
  const edit = async (id: string) => {
    const item = await take(id)
    if (item) onDraftChange(draft.trim() ? `${item.text}\n${draft}` : item.text)
  }
  const sendNow = async (id: string) => {
    const item = await take(id)
    if (item) await chat.sendNow(item.text)
  }
  return (
    <div className="mw-composer">
      <QueuedCards
        items={chat.queue}
        onEdit={(id) => void edit(id)}
        onCancel={(id) => void chat.cancelQueued(id)}
        onSendNow={(id) => void sendNow(id)}
      />
      <RunningPill items={runningItems(chat.blocks, chat.status, chat.blocks, chat.activity)} />
      <ChatComposer
        value={draft}
        onChange={onDraftChange}
        onSubmit={send}
        isDisabled={view.isDisabled}
        placeholder={
          view.isStopShown ? 'Claude is working. Write the next message…' : 'Message Claude'
        }
        drawer={
          attachments.length > 0 ? (
            <ChatComposerDrawer>
              <AttachmentChips
                attachments={attachments}
                onRemove={(id) => onRemoveAttachment?.(id)}
              />
            </ChatComposerDrawer>
          ) : undefined
        }
        sendActions={
          view.isStopShown ? (
            <Button label="Stop" size="sm" icon={<Icon icon="stop" />} onClick={chat.cancel} />
          ) : undefined
        }
        headerActions={
          looksLikeBrief(draft) ? (
            <ApplyBriefChip
              generationId={generationId}
              draft={draft}
              isBusy={chat.status === 'thinking'}
              onApplied={(message) => {
                onDraftChange('')
                void chat.submit(message)
              }}
            />
          ) : undefined
        }
      />
      {contextParts.length > 0 && (
        <Text type="supporting" size="sm">
          {contextParts.join(' · ')}
        </Text>
      )}
    </div>
  )
}
