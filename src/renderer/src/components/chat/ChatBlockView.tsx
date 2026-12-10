import type { ReactNode } from 'react'
import type { OutputDetail } from '@shared/assets/gallery'
import type { ChatBlock } from '@shared/chat-blocks'
import { notImplemented } from '../../lib/sessions/not-implemented'
import type { ChatActions } from './ChatView'

type Of<T extends ChatBlock['type']> = Extract<ChatBlock, { type: T }>

/** How job and output blocks show media; defaults are W3's JobChip and W7's OutputPreview. */
export type BlockRenderers = {
  /** Default `<JobChip jobId label />` (spec 049): follows the job live. */
  renderJob?: (block: Of<'job'>) => ReactNode
  /** Default `<OutputPreview detail versionId size="block" />` (spec 053). */
  renderOutput?: (block: Of<'output'>, detail: OutputDetail | null | undefined) => ReactNode
}

type Props = BlockRenderers & {
  block: ChatBlock
  isLast: boolean
  /** `outputs:get` results by outputId, fetched by the chat hook; undefined while loading. */
  outputs?: Readonly<Record<string, OutputDetail | null | undefined>>
} & Pick<ChatActions, 'onSend' | 'onRetry'>

/**
 * AC-40: renders each block type with `data-block="<type>"`: text (user/agent, mention chips "@name"),
 * thinking, tool-call (label + state), job (`renderJob`), output (title + kind + `renderOutput`,
 * Approve / Request changes until decided, "Removed" when rolled back), questions (answerable until
 * answered/superseded; answers sent as a `questions` UserMessage), plan (Approve / Request changes),
 * research, note (muted line), error (message + Retry when `canRetry` and last).
 */
export function ChatBlockView(props: Props): ReactNode {
  return notImplemented(`ChatBlockView(${props.block.type})`)
}
