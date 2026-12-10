import type { ReactNode } from 'react'
import type { SendMode } from '@shared/blocks-stream'
import type { UserMessage } from '@shared/chat-blocks'
import type { OutputDetail } from '@shared/assets/gallery'
import type { Element } from '@shared/elements'
import type { ComposerDraft } from '../../lib/chat/composer'
import type { ChatViewState } from '../../lib/chat/events'
import type { BlockRenderers } from './ChatBlockView'
import { notImplemented } from '../../lib/sessions/not-implemented'

export type ChatActions = {
  onSend: (message: UserMessage, mode: SendMode) => void
  onCancel: () => void
  onCancelQueued: (queuedId: string) => void
  onRetry: () => void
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

/** AC-40: ChatTranscript of `state.blocks`, then QueuedMessages, then ChatComposer. */
export function ChatView(props: Props): ReactNode {
  return notImplemented(`ChatView(${props.state.blocks.length})`)
}
