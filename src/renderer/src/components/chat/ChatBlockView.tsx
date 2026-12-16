import type { ReactNode } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { OutputDetail } from '@shared/assets/gallery'
import type { ChatBlock } from '@shared/chat-blocks'
import { OutputPreview } from '../gallery/OutputPreview'
import { ArtifactCard } from './ArtifactCard'
import { ConfirmCard } from './blocks/ConfirmCard'
import { DecisionActions } from './blocks/DecisionActions'
import { FontOptionsBlock } from './blocks/FontOptionsBlock'
import { FramesStrip } from './blocks/FramesStrip'
import { MemoryNotice } from './blocks/MemoryNotice'
import { NoticeLine } from './blocks/NoticeLine'
import type { MessageStatus } from '../../lib/chat/message-status'
import { PaletteOptionsBlock } from './blocks/PaletteOptionsBlock'
import { ProblemCard } from './blocks/ProblemCard'
import { QuestionsCard } from './blocks/QuestionsCard'
import { ResearchLine, TextBubble, ThinkingLine, ToolLine, TurnLine } from './blocks/SmallBlocks'
import type { ChatActions } from './ChatView'
import { defaultRenderers } from './default-renderers'
import { NoticeRow } from './NoticeRow'
import { UserMessageRow } from './UserMessageRow'

import { invokeHarness } from '../../lib/sessions/harness-ipc'

const retryJob = (jobId: string | undefined): Promise<unknown> =>
  jobId ? invokeHarness('jobs:retry', { jobId }).catch(() => undefined) : Promise.resolve()

type Of<T extends ChatBlock['type']> = Extract<ChatBlock, { type: T }>

/** How job and output blocks show media; defaults are W3's JobChip and W7's OutputPreview. */
export type BlockRenderers = {
  /** Default `<JobChip jobId label />` (spec 049): follows the job live. */
  renderJob?: (block: Of<'job'>) => ReactNode
  /** Default `<OutputPreview detail versionId size="block" />` (spec 053). */
  renderOutput?: (block: Of<'output'>, detail: OutputDetail | null | undefined) => ReactNode
}

export type BlockViewProps = BlockRenderers & {
  block: ChatBlock
  isLast: boolean
  /** `outputs:get` results by outputId, fetched by the chat hook; undefined while loading. */
  outputs?: Readonly<Record<string, OutputDetail | null | undefined>>
  /** Sent or Delivered, set on the newest user message only (AC-1). */
  userStatus?: MessageStatus
  /** Opens the preview panel on this output version (AC-3). */
  onOpenOutput?: (block: Of<'output'>) => void
  /** Set while the questions sheet is closed: reopens it from the open questions line. */
  onOpenQuestions?: () => void
} & Pick<ChatActions, 'onSend' | 'onRetry' | 'onCancelWait'>

function Body(props: BlockViewProps): ReactNode {
  const { block, onSend } = props
  const renderJob = props.renderJob ?? defaultRenderers.renderJob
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
      return <QuestionsCard block={block} onOpenSheet={props.onOpenQuestions} />
    case 'confirm':
      return <ConfirmCard block={block} />
    case 'palette-options':
      return <PaletteOptionsBlock block={block} />
    case 'font-options':
      return <FontOptionsBlock block={block} />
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
        <Stack gap={2}>
          {!block.removed && props.outputs?.[block.outputId] !== null && (
            <OutputPreview
              detail={props.outputs?.[block.outputId]}
              versionId={block.versionId}
              size="block"
            />
          )}
          <ArtifactCard
            block={block}
            detail={props.outputs?.[block.outputId]}
            onOpen={props.onOpenOutput && (() => props.onOpenOutput?.(block))}
          />
          {!block.removed && (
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
      )
    case 'frames':
      return <FramesStrip block={block} />
    case 'problem':
      return (
        <ProblemCard
          block={block}
          onFix={() =>
            onSend(
              {
                kind: 'text',
                text: `Please fix this and carry on: ${block.title}. ${block.detail}`.slice(
                  0,
                  1800,
                ),
              },
              'queue',
            )
          }
          onRetry={block.jobId ? () => void retryJob(block.jobId) : undefined}
        />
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
 * thinking, tool-call (label + state), job (`renderJob`), output (artifact card that opens the preview panel,
 * Approve / Request changes until decided, "Removed" when rolled back), questions (an "Awaiting user input"
 * line while open, answered in the questions sheet; then a summary), plan (Approve / Request changes),
 * research, note (muted line), error (message + Retry when `canRetry` and last).
 */
export function ChatBlockView(props: BlockViewProps): ReactNode {
  return (
    <div data-block={props.block.type} data-block-id={props.block.id}>
      <Body {...props} />
    </div>
  )
}
