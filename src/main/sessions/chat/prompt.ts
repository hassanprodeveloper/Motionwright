import type { ChatBlock, UserMessage } from '@shared/chat-blocks'
import { answerText } from '@shared/questions'

const withNote = (head: string, note?: string): string => {
  const n = note?.trim()
  return n ? `${head} Note: ${n}` : head
}

/**
 * The prompt text the agent receives for a non-text message (AC-25..AC-27), for example
 * "Answered “Style”: Bold; Something else: neon" or "Plan approved." / "Changes requested: <note>".
 * Each prompt names the block it answers so the agent can match it.
 */
export function promptFor(
  message: Exclude<UserMessage, { kind: 'text' }>,
  block: ChatBlock,
): string {
  if (message.kind === 'questions' && block.type === 'questions') {
    return block.questions
      .flatMap((q) => {
        const a = message.answers.find((x) => x.questionId === q.id)
        return a ? [`Answered “${q.header}”: ${answerText(q, a)}`] : []
      })
      .join('\n')
  }
  if (message.kind === 'plan-decision' && block.type === 'plan') {
    const head =
      message.decision === 'approved'
        ? `Plan “${block.title}” approved.`
        : `Changes requested to plan “${block.title}”.`
    return withNote(head, message.note)
  }
  if (message.kind === 'output-decision' && block.type === 'output') {
    const head =
      message.decision === 'approved'
        ? `Output “${block.title}” (${block.versionId}) approved.`
        : `Changes requested to output “${block.title}” (${block.versionId}).`
    return withNote(head, message.note)
  }
  throw new Error(`The ${message.kind} message does not match block ${block.id}.`)
}
