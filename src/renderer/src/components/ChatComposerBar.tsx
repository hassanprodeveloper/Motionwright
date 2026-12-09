import type { ClipboardEvent } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { ChatComposer, ChatComposerDrawer } from '@astryxdesign/core/Chat'
import { Icon } from '@astryxdesign/core/Icon'
import { Text } from '@astryxdesign/core/Text'
import { looksLikeBrief } from '../lib/brief-view'
import { composerView } from '../lib/chat-view'
import { runningItems } from '../lib/running-view'
import { errorMessage } from '../lib/screen-state'
import type { Attachments } from '../lib/use-attachments'
import type { useChat } from '../lib/use-chat'
import { ApplyBriefChip } from './ApplyBriefChip'
import { AttachMenu } from './AttachMenu'
import { ComposerAttachments } from './ComposerAttachments'
import { QueuedCards } from './QueuedCards'
import { RunningPill } from './RunningPill'

type Props = {
  generationId: string
  chat: ReturnType<typeof useChat>
  draft: string
  onDraftChange: (value: string) => void
  /** The line under the box: what this chat makes and how. */
  contextParts?: string[]
  /** The images waiting to be sent with the message. */
  attach: Attachments
  /** Opens the Reference media picker. */
  onOpenLibrary?: () => void
}

/** The prompt box. It never locks: while Claude works a message waits as a queued card above it. */
export function ChatComposerBar({
  generationId,
  chat,
  draft,
  onDraftChange,
  contextParts = [],
  attach,
  onOpenLibrary,
}: Props) {
  const view = composerView(chat.status, chat.isOpened, draft, attach.count)
  const send = (text: string) => {
    if (!composerView(chat.status, chat.isOpened, text, attach.count).canSend) return
    const refs = attach.items
    onDraftChange('')
    attach.clear()
    // A refusal (an image that vanished, too many) hands the message and the images back.
    void chat
      .submit(
        text,
        refs.map((r) => r.id),
      )
      .catch((e: unknown) => {
        onDraftChange(text)
        attach.restore(refs)
        attach.report(errorMessage(e))
      })
  }
  // Edit and Send now take the message back first, then reuse it (it is gone from the queue if delivered).
  const take = async (id: string) => {
    const item = chat.queue.find((i) => i.id === id)
    if (item) await chat.cancelQueued(id)
    return item
  }
  const edit = async (id: string) => {
    const item = await take(id)
    if (!item) return
    onDraftChange(draft.trim() ? `${item.text}\n${draft}` : item.text)
    attach.restore(item.attachments ?? [])
  }
  const sendNow = async (id: string) => {
    const item = await take(id)
    if (item)
      await chat
        .sendNow(
          item.text,
          (item.attachments ?? []).map((a) => a.id),
        )
        .catch((e: unknown) => attach.report(errorMessage(e)))
  }
  // Pasted images become attachments; pasted text still lands in the box.
  const onPaste = (e: ClipboardEvent) => {
    const files = [...e.clipboardData.files]
    if (files.length === 0) return
    if (!e.clipboardData.getData('text/plain')) e.preventDefault()
    void attach.addFiles(files, 'paste')
  }
  return (
    <div className="mw-composer" onPaste={onPaste}>
      <QueuedCards
        generationId={generationId}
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
          attach.count > 0 || attach.problems.length > 0 ? (
            <ChatComposerDrawer>
              <ComposerAttachments generationId={generationId} attach={attach} />
            </ChatComposerDrawer>
          ) : undefined
        }
        footerActions={
          <AttachMenu
            isDisabled={view.isDisabled}
            onUpload={() => void attach.pick()}
            onFromLibrary={onOpenLibrary}
          />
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
