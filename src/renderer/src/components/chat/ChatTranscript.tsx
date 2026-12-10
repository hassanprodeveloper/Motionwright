import type { ReactNode } from 'react'
import type { ChatBlock } from '@shared/chat-blocks'
import type { OutputDetail } from '@shared/assets/gallery'
import type { BlockRenderers } from './ChatBlockView'
import type { ChatActions } from './ChatView'
import { notImplemented } from '../../lib/sessions/not-implemented'

type Props = {
  blocks: ChatBlock[]
  isRunning: boolean
  outputs?: Readonly<Record<string, OutputDetail | null | undefined>>
} & BlockRenderers &
  Pick<ChatActions, 'onSend' | 'onRetry'>

/** AC-40: one ChatBlockView per block in order; `turn` blocks show as "Worked for <n>s". */
export function ChatTranscript(props: Props): ReactNode {
  return notImplemented(`ChatTranscript(${props.blocks.length})`)
}
