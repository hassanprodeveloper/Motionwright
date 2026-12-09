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

/** What one block of the answer is: a text bubble, or its card in a full-width ghost bubble. */
function Piece({ block, handlers }: { block: MessageBlock; handlers: BlockHandlers }) {
  if (block.type === 'text')
    return block.text === '' ? null : (
      <ChatMessageBubble variant="ghost">
        <Markdown density="compact" isStreaming={block.streaming} onLinkClick={() => false}>
          {block.text}
        </Markdown>
      </ChatMessageBubble>
    )
  return (
    <ChatMessageBubble variant="ghost" width="100%">
      <BlockView block={block} {...handlers} />
    </ChatMessageBubble>
  )
}

/**
 * One assistant turn, as in the template: a single `ChatMessage` holding the steps (tool-call group),
 * the answer bubbles and cards in order, then the metadata row with Copy.
 */
export function TurnView({ turn, clock, activity, handlers }: Props) {
  const hasActivity = turn.isLive || turn.steps.length > 0
  const answers = turn.rest.filter((b) => b.type === 'text')
  const results = turn.rest.flatMap((b) => (b.type === 'result' && !b.removed ? [b] : []))
  const last = answers[answers.length - 1]
  const at = last?.type === 'text' ? (last.endedAt ?? last.at) : undefined
  const hasBody = turn.rest.some((b) => b.type !== 'text' || b.text !== '')
  if (!hasActivity && !hasBody) return null
  return (
    <ChatMessage
      sender="assistant"
      avatar={<Avatar name="Claude" size="md" />}
      name="Claude"
      metadata={
        answers.length > 0 && !turn.isLive ? (
          <MessageActions
            text={answers.map((b) => (b.type === 'text' ? b.text : '')).join('\n\n')}
            at={at}
          />
        ) : undefined
      }
    >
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
      {turn.rest.map((b) => (
        <Piece key={b.id} block={b} handlers={handlers} />
      ))}
      {!turn.isLive &&
        results.map((r) => (
          <ChatMessageBubble key={`created-${r.id}`} variant="ghost" width="100%">
            <CreatedRow block={r} />
          </ChatMessageBubble>
        ))}
    </ChatMessage>
  )
}
