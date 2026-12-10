import { randomUUID } from 'node:crypto'
import type { AttachmentRef } from '@shared/attachments'
import type { UserMessage } from '@shared/blocks'
import type { BrandWiring } from '../brand/port'
import type { GenerationStore } from '../generations/store'
import type { AudioChoices } from '../library/choices'
import type { ChatLog } from './log'
import { BRAND_BASICS_ID } from '../brand/basics'
import { applyBrandBasics } from './apply-brand'
import { briefFromAnswers } from '../presets/questions'
import { keepBriefLook } from '../brief/keep'
import { readPreset } from '../presets/snapshot'
import { validateAnswers } from '@shared/questions'
import { START_FORM_ID, settingsFromStartForm } from './start-form'

/** Records what the user did in the chat: the block change plus the decision or feedback it implies. */
export function createApply(
  store: GenerationStore,
  add: ChatLog['add'],
  patch: ChatLog['patch'],
  choices: () => Promise<AudioChoices>,
  brand?: BrandWiring,
) {
  /** Resolves to false when the message was refused and the agent should not run (a bad brand basics form). */
  return async function applyUserMessage(
    id: string,
    msg: UserMessage,
    attachments: readonly AttachmentRef[] = [],
  ): Promise<boolean | void> {
    if (msg.kind === 'text')
      return add(id, {
        type: 'text',
        id: randomUUID(),
        role: 'user',
        text: msg.text,
        ...(attachments.length ? { attachments: [...attachments] } : {}),
      })
    if (msg.kind === 'form') {
      if (brand && msg.formId.startsWith(BRAND_BASICS_ID))
        return applyBrandBasics(id, msg.formId, msg.values, { store, patch, brand })
      if (msg.formId === START_FORM_ID) {
        const kits = (await brand?.kits()) ?? []
        const current = await store.readSettings(id)
        const next = keepBriefLook(
          current,
          settingsFromStartForm(current, msg.values, await choices(), kits),
        )
        await store.writeSettings(id, next)
        const g = await store.get(id)
        if (g) {
          const answers = briefFromAnswers(
            await readPreset(store.folder(id), g.destination),
            msg.values,
          )
          if (answers) await store.writeBrief(id, answers)
        }
        if (next.brandKitId) await brand?.attach(id, next.brandKitId)
      }
      return patch(id, msg.formId, { isSubmitted: true, values: msg.values })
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
      return patch(id, card.id, { answers: msg.answers, error: '' })
    }
    if (msg.kind === 'choice') return patch(id, msg.choicesId, { selected: msg.selected })
    if (msg.kind === 'palette') return false // brand kit sessions only (spec 049)
    const [target, label] =
      msg.kind === 'result-decision' ? [msg.resultId, 'Draft'] : [msg.planId, 'Plan']
    await patch(id, target, { decision: msg.decision })
    if (msg.decision === 'approved') await store.appendDecision(id, `${label} approved`)
    else if (msg.note) await store.appendFeedback(id, msg.note)
  }
}
