import { Avatar } from '@astryxdesign/core/Avatar'
import { ChatMessage, ChatMessageBubble } from '@astryxdesign/core/Chat'
import type { MessageBlock } from '@shared/blocks'
import type { Activity, TurnClock } from '@shared/blocks-stream'
import type { Turn } from '../lib/turn-view'
import { BlockView } from './blocks/BlockView'
import type { BlockHandlers } from './blocks/BlockView'
import { ChatRow } from './ChatRow'
import { CreatedRow } from './CreatedRow'
import { MessageActions } from './MessageActions'
import { TurnActivity } from './TurnActivity'

type Props = {
  turn: Turn
  clock?: TurnClock
  activity?: Activity
  handlers: BlockHandlers
}

/** One assistant turn: activity (live or "Worked for"), then the answer and cards, then hover actions. */
export function TurnView({ turn, clock, activity, handlers }: Props) {
  const hasActivity = turn.isLive || turn.steps.length > 0
  const answers = turn.rest.filter((b) => b.type === 'text')
  const results = turn.rest.flatMap((b) => (b.type === 'result' && !b.removed ? [b] : []))
  const last = answers[answers.length - 1]
  const at = last?.type === 'text' ? (last.endedAt ?? last.at) : undefined
  const renderStep = (b: MessageBlock) => <BlockView key={b.id} block={b} {...handlers} />
  return (
    <div className="mw-turn">
      {hasActivity && (
        <ChatMessage
          sender="assistant"
          avatar={<Avatar name="Claude" size="sm" tooltip={false} />}
          name="Claude"
        >
          <ChatMessageBubble variant="ghost" width="100%">
            <TurnActivity turn={turn} clock={clock} activity={activity} renderStep={renderStep} />
          </ChatMessageBubble>
        </ChatMessage>
      )}
      {turn.rest.map((b, i) => (
        <ChatRow key={b.id} block={b} isRunStart={i === 0 && !hasActivity}>
          <BlockView block={b} {...handlers} />
        </ChatRow>
      ))}
      {results.length > 0 && !turn.isLive && (
        <div className="mw-turn-extras">
          {results.map((r) => (
            <CreatedRow key={r.id} block={r} />
          ))}
        </div>
      )}
      {answers.length > 0 && !turn.isLive && (
        <div className="mw-turn-extras">
          <MessageActions
            text={answers.map((b) => (b.type === 'text' ? b.text : '')).join('\n\n')}
            at={at}
          />
        </div>
      )}
    </div>
  )
}
