import { ChatToolCalls } from '@astryxdesign/core/Chat'
import type { ChatToolCallItem } from '@astryxdesign/core/Chat'
import { Text } from '@astryxdesign/core/Text'
import type { MessageBlock } from '@shared/blocks'
import { stepCalls } from '../../lib/step-calls'
import { ResearchSources } from './ResearchSources'

type Props = {
  steps: readonly MessageBlock[]
  generationId: string
  /** Open the group (while Claude works) or keep it closed. Ignored when `isExpanded` is given. */
  defaultIsExpanded?: boolean
  /** Controlled open state, for a group inside a disclosure that already says what it is. */
  isExpanded?: boolean
  label?: string
}

const detailBox = {
  whiteSpace: 'pre-wrap',
  overflowWrap: 'anywhere',
  maxHeight: '12rem',
  overflowY: 'auto',
} as const

/** A turn's steps (reasoning, tools, web research) as the template's tool-call group. */
export function StepCalls({ steps, generationId, ...open }: Props) {
  const items: ChatToolCallItem[] = stepCalls(steps).map((c) => {
    const block = steps.find((s) => s.id === c.key)
    const detail =
      block?.type === 'research' && block.state === 'done' ? (
        <ResearchSources block={block} generationId={generationId} />
      ) : c.detail ? (
        <div style={detailBox}>
          <Text type="supporting">{c.detail}</Text>
        </div>
      ) : undefined
    return {
      key: c.key,
      name: c.name,
      target: c.target,
      status: c.status,
      duration: c.duration,
      errorMessage: c.errorMessage,
      resultDetail: detail,
    }
  })
  return <ChatToolCalls calls={items} {...open} />
}
