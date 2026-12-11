import type { ReactNode } from 'react'
import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { OutputDetail } from '@shared/assets/gallery'
import type { ChatBlock } from '@shared/chat-blocks'
import { ConfirmCard } from './blocks/ConfirmCard'
import { DecisionActions } from './blocks/DecisionActions'
import { MemoryNotice } from './blocks/MemoryNotice'
import { NoticeLine } from './blocks/NoticeLine'
import type { MessageStatus } from '../../lib/chat/message-status'
import { QuestionsCard } from './blocks/QuestionsCard'
import { ResearchLine, TextBubble, ThinkingLine, ToolLine, TurnLine } from './blocks/SmallBlocks'
import type { ChatActions } from './ChatView'
import { defaultRenderers } from './default-renderers'
import { NoticeRow } from './NoticeRow'
import { UserMessageRow } from './UserMessageRow'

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
  /** Sent or Delivered, set on the newest user message only (AC-1). */
  userStatus?: MessageStatus
} & Pick<ChatActions, 'onSend' | 'onRetry' | 'onCancelWait'>

function Body(props: Props): ReactNode {
  const { block, onSend } = props
  const renderJob = props.renderJob ?? defaultRenderers.renderJob
  const renderOutput = props.renderOutput ?? defaultRenderers.renderOutput
  switch (block.type) {
    case 'text':
      return block.role === 'user' ? (
        <UserMessageRow block={block} status={props.userStatus} />
      ) : (
        <TextBubble block={block} />
      )
    case 'thinking':
      return <ThinkingLine block={block} />
    case 'tool-call':
      return <ToolLine block={block} />
    case 'turn':
      return <TurnLine block={block} />
    case 'research':
      return <ResearchLine block={block} />
    case 'questions':
      return <QuestionsCard block={block} onSend={onSend} />
    case 'confirm':
      return <ConfirmCard block={block} />
    case 'job':
      return renderJob(block)
    case 'note':
      return <NoticeRow text={block.text} />
    case 'notice':
      return block.topic === 'memory' ? (
        <MemoryNotice block={block} />
      ) : (
        <NoticeLine block={block} onCancelWait={props.onCancelWait} />
      )
    case 'plan':
      return (
        <Card>
          <Stack gap={2}>
            <Text weight="semibold">{block.title}</Text>
            <Text>{block.summary}</Text>
            <ol>
              {block.steps.map((s, i) => (
                <li key={i}>
                  <Text>{s.title}</Text>
                  {s.detail && <Text type="supporting">{` · ${s.detail}`}</Text>}
                </li>
              ))}
            </ol>
            <DecisionActions
              decision={block.decision}
              onDecide={(decision, note) =>
                onSend({ kind: 'plan-decision', planId: block.id, decision, note }, 'queue')
              }
            />
          </Stack>
        </Card>
      )
    case 'output':
      return (
        <Card>
          <Stack gap={2}>
            <Stack direction="horizontal" gap={1.5} align="center">
              <Text weight="semibold">{block.title}</Text>
              <Badge label={`${block.kind} · ${block.versionId}`} />
            </Stack>
            {renderOutput(block, props.outputs?.[block.outputId])}
            {block.removed ? (
              <Badge label="Removed" variant="neutral" />
            ) : (
              <DecisionActions
                decision={block.decision}
                onDecide={(decision, note) =>
                  onSend(
                    { kind: 'output-decision', outputBlockId: block.id, decision, note },
                    'queue',
                  )
                }
              />
            )}
          </Stack>
        </Card>
      )
    case 'error':
      return (
        <Card variant="red">
          <Stack direction="horizontal" gap={2} align="center" justify="between">
            <Text>{block.message}</Text>
            {block.canRetry && props.isLast && <Button label="Retry" onClick={props.onRetry} />}
          </Stack>
        </Card>
      )
  }
}

/**
 * AC-40: renders each block type with `data-block="<type>"`: text (user/agent, mention chips "@name"),
 * thinking, tool-call (label + state), job (`renderJob`), output (title + kind + `renderOutput`,
 * Approve / Request changes until decided, "Removed" when rolled back), questions (answerable until
 * answered/superseded; answers sent as a `questions` UserMessage), plan (Approve / Request changes),
 * research, note (muted line), error (message + Retry when `canRetry` and last).
 */
export function ChatBlockView(props: Props): ReactNode {
  return (
    <div data-block={props.block.type} data-block-id={props.block.id}>
      <Body {...props} />
    </div>
  )
}
