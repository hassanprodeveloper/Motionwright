import { randomUUID } from 'node:crypto'
import type { AskQuestionsInput } from '@shared/questions'
import type { MessageBlock } from '@shared/blocks'
import type { GenerationStore } from '../generations/store'
import type { ToolResult } from './port'

type Deps = {
  id: string
  store: Pick<GenerationStore, 'readChat'>
  emit: (b: MessageBlock) => Promise<void>
}

/** True while a questions card still waits for an answer (not answered, not answered in chat). */
export const isOpenQuestions = (b: MessageBlock): boolean =>
  b.type === 'questions' && !b.answers && !b.superseded

/** ask_questions (spec 027): one card for the whole batch; refused while another card is open. */
export async function askQuestions(
  { id, store, emit }: Deps,
  input: AskQuestionsInput,
): Promise<ToolResult> {
  if ((await store.readChat(id)).some(isOpenQuestions))
    return {
      ok: false,
      error:
        'A questions card is already open. Do not ask again; carry on, or wait for the answer. Put any further questions in your next card after the user answers.',
    }
  await emit({
    type: 'questions',
    id: randomUUID(),
    ...(input.title ? { title: input.title } : {}),
    questions: input.questions,
  })
  return {
    ok: true,
    message:
      'Questions shown. It is optional to answer in the card: the user may also type the answer in the message box. Stop and wait for their answer; do not plan or build yet.',
  }
}
