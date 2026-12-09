import type { MessageBlock } from '@shared/blocks'
import type { GenerationStore } from '../generations/store'
import type { ChatLog } from './log'

/** A question the app drew that still waits for an answer: an unsent form, or choices with no pick (spec 024). */
export const isOpenQuestion = (b: MessageBlock): boolean =>
  (b.type === 'form' && !b.isSubmitted && !b.superseded) ||
  (b.type === 'choices' && !b.selected && !b.superseded) ||
  (b.type === 'questions' && !b.answers && !b.superseded)

const describe = (b: MessageBlock): string =>
  b.type === 'form'
    ? `form "${b.title}" (fields: ${b.fields.map((f) => f.label).join(', ')})`
    : b.type === 'choices'
      ? `choices "${b.prompt}" (options: ${b.options.map((o) => o.label).join(', ')})`
      : b.type === 'questions'
        ? `questions (${b.questions.map((q) => `"${q.question}"`).join(', ')})`
        : ''

/**
 * Marks every open form and choices block as answered in chat (patch event, so the screen can show it) and
 * returns what they were, for the agent. Questions never block: a typed message is a valid answer.
 */
export async function supersedeOpen(
  store: Pick<GenerationStore, 'readChat'>,
  patch: ChatLog['patch'],
  id: string,
  only: (b: MessageBlock) => boolean = () => true,
): Promise<string[]> {
  const open = (await store.readChat(id)).filter((b) => isOpenQuestion(b) && only(b))
  for (const b of open) await patch(id, b.id, { superseded: true })
  return open.map(describe)
}

/** The sentence added to the agent's prompt when a typed message replaced open questions. */
export const supersededNote = (what: readonly string[]): string =>
  what.length
    ? `[The user answered in the message box instead of the open ${what.join('; ')}. Treat their message as the answer: use any values it contains, never show those questions again, and carry on with the work.]\n`
    : ''
