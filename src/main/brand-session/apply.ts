import { randomUUID } from 'node:crypto'
import type { AttachmentRef } from '@shared/attachments'
import type { UserMessage } from '@shared/blocks'
import { validateAnswers } from '@shared/questions'
import type { ChatLog } from '../chat/log'
import type { BrandSessionStore } from './store'

/**
 * Records what the user did in a brand kit chat: the message, a submitted form, a pick or the answers of a
 * questions card (validated like a generation's, spec 027). False when the message was refused.
 */
export function createBrandApply(
  store: Pick<BrandSessionStore, 'readChat'>,
  add: ChatLog['add'],
  patch: ChatLog['patch'],
) {
  return async function apply(
    id: string,
    msg: UserMessage,
    attachments: readonly AttachmentRef[] = [],
  ): Promise<boolean> {
    if (msg.kind === 'text') {
      await add(id, {
        type: 'text',
        id: randomUUID(),
        role: 'user',
        text: msg.text,
        ...(attachments.length ? { attachments: [...attachments] } : {}),
      })
      return true
    }
    if (msg.kind === 'form') {
      await patch(id, msg.formId, { isSubmitted: true, values: msg.values })
      return true
    }
    if (msg.kind === 'choice') {
      await patch(id, msg.choicesId, { selected: msg.selected })
      return true
    }
    if (msg.kind === 'questions') {
      const card = (await store.readChat(id)).find(
        (b) => b.type === 'questions' && b.id === msg.questionsId,
      )
      if (card?.type !== 'questions') return false
      const problem = card.answers
        ? 'These questions were already answered.'
        : validateAnswers(card.questions, msg.answers)
      if (problem) {
        await patch(id, card.id, { error: problem })
        return false
      }
      await patch(id, card.id, { answers: msg.answers, error: '' })
      return true
    }
    return false
  }
}
