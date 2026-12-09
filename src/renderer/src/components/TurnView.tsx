import type { ReactNode } from 'react'
import { Avatar } from '@astryxdesign/core/Avatar'
import { ChatMessage, ChatMessageBubble } from '@astryxdesign/core/Chat'
import { Markdown } from '@astryxdesign/core/Markdown'
import type { MessageBlock } from '@shared/blocks'
import type { Activity, TurnClock } from '@shared/blocks-stream'
import type { Turn } from '../lib/turn-view'
import { BlockView } from './blocks/BlockView'
import type { BlockHandlers } from './blocks/BlockView'
import { CreatedRow } from './CreatedRow'
import { MessageActions } from './MessageActions'
import { TurnActivity } from './TurnActivity'

type Props = {
  turn: Turn
  clock?: TurnClock
  activity?: Activity
  handlers: BlockHandlers
}

type Item = { key: string; draw: (metadata?: ReactNode) => ReactNode }

/** What one block of the answer is: a text bubble, or its card in a full-width ghost bubble. */
function pieceOf(block: MessageBlock, handlers: BlockHandlers): Item[] {
  if (block.type === 'text')
    return block.text === ''
      ? []
      : [
          {
            key: block.id,
            draw: (metadata) => (
              <ChatMessageBubble key={block.id} variant="ghost" metadata={metadata}>
                <Markdown density="compact" isStreaming={block.streaming} onLinkClick={() => false}>
                  {block.text}
                </Markdown>
              </ChatMessageBubble>
            ),
          },
        ]
  return [
    {
      key: block.id,
      draw: (metadata) => (
        <ChatMessageBubble key={block.id} variant="ghost" width="100%" metadata={metadata}>
          <BlockView block={block} {...handlers} />
        </ChatMessageBubble>
      ),
    },
  ]
}

/**
 * One assistant turn, as in the template: a single `ChatMessage` holding the steps (tool-call group),
 * the answer bubbles and cards in order; the metadata row with Copy rides the last bubble, aligned
 * with its text.
 */
export function TurnView({ turn, clock, activity, handlers }: Props) {
  const hasActivity = turn.isLive || turn.steps.length > 0
  const answers = turn.rest.filter((b) => b.type === 'text')
  const results = turn.rest.flatMap((b) => (b.type === 'result' && !b.removed ? [b] : []))
  const last = answers[answers.length - 1]
  const at = last?.type === 'text' ? (last.endedAt ?? last.at) : undefined
  const items: Item[] = [
    ...turn.rest.flatMap((b) => pieceOf(b, handlers)),
    ...(turn.isLive
      ? []
      : results.map((r) => ({
          key: `created-${r.id}`,
          draw: (metadata?: ReactNode) => (
            <ChatMessageBubble
              key={`created-${r.id}`}
              variant="ghost"
              width="100%"
              metadata={metadata}
            >
              <CreatedRow
                block={r}
                onOpen={
                  handlers.onOpenArtifact
                    ? () => handlers.onOpenArtifact?.(r.versionId)
                    : undefined
                }
              />
            </ChatMessageBubble>
          ),
        }))),
  ]
  if (!hasActivity && items.length === 0) return null
  const meta =
    answers.length > 0 && !turn.isLive ? (
      <MessageActions
        text={answers.map((b) => (b.type === 'text' ? b.text : '')).join('\n\n')}
        at={at}
      />
    ) : undefined
  return (
    <ChatMessage sender="assistant" avatar={<Avatar name="Claude" size="md" />}>
      {hasActivity && (
        <ChatMessageBubble variant="ghost" width="100%">
          <TurnActivity
            turn={turn}
            generationId={handlers.generationId}
            clock={clock}
            activity={activity}
          />
        </ChatMessageBubble>
      )}
      {items.map((item, i) => item.draw(i === items.length - 1 ? meta : undefined))}
    </ChatMessage>
  )
}
