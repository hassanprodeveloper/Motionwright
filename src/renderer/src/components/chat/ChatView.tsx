import type { ReactNode } from 'react'
import { Stack } from '@astryxdesign/core/Stack'
import type { SendMode } from '@shared/blocks-stream'
import type { UserMessage } from '@shared/chat-blocks'
import type { OutputDetail } from '@shared/assets/gallery'
import type { Element } from '@shared/elements'
import { buildTextMessage, type ComposerDraft } from '../../lib/chat/composer'
import type { ChatViewState } from '../../lib/chat/events'
import type { BlockRenderers } from './ChatBlockView'
import { ChatComposer } from './ChatComposer'
import { ChatTranscript } from './ChatTranscript'
import { QueuedMessages } from './QueuedMessages'

export type ChatActions = {
  onSend: (message: UserMessage, mode: SendMode) => void
  onCancel: () => void
  onCancelQueued: (queuedId: string) => void
  onRetry: () => void
  /** Cancels a "waiting to carry on" notice (spec 054). */
  onCancelWait?: (token: string) => void
}

type Props = ChatActions & {
  state: ChatViewState
  draft: ComposerDraft
  onDraftChange: (draft: ComposerDraft) => void
  /** Library elements for @-mentions in the composer (W7 MentionPicker inside ChatComposer). */
  elements: readonly Element[]
  /** `outputs:get` results by outputId for output blocks. */
  outputs?: Readonly<Record<string, OutputDetail | null | undefined>>
} & BlockRenderers

export const EMPTY_DRAFT: ComposerDraft = { text: '', mentions: [], attachmentIds: [] }

/** AC-40: ChatTranscript of `state.blocks`, then QueuedMessages, then ChatComposer. */
export function ChatView(props: Props): ReactNode {
  const { state, draft, onDraftChange } = props
  const send = (mode: SendMode): void => {
    const built = buildTextMessage(draft)
    if (!built.ok) return
    onDraftChange(EMPTY_DRAFT)
    props.onSend(built.message, mode)
  }
  return (
    <Stack gap={3} height="100%">
      <div style={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto' }}>
        <ChatTranscript
          blocks={state.blocks}
          isRunning={state.isRunning}
          outputs={props.outputs}
          renderJob={props.renderJob}
          renderOutput={props.renderOutput}
          onSend={props.onSend}
          onRetry={props.onRetry}
          onCancelWait={props.onCancelWait}
        />
      </div>
      <QueuedMessages queue={state.queue} onCancel={props.onCancelQueued} />
      <ChatComposer
        draft={draft}
        isRunning={state.isRunning}
        onDraftChange={onDraftChange}
        onSend={send}
        onStop={props.onCancel}
        elements={props.elements}
      />
    </Stack>
  )
}
