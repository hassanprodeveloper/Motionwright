import { randomUUID } from 'node:crypto'
import type { UserMessage } from '@shared/blocks'
import type { BrandWiring } from '../brand/port'
import type { GenerationStore } from '../generations/store'
import type { AudioChoices } from '../library/choices'
import type { ChatLog } from './log'
import { START_FORM_ID, settingsFromStartForm } from './start-form'

/** Records what the user did in the chat: the block change plus the decision or feedback it implies. */
export function createApply(
  store: GenerationStore,
  add: ChatLog['add'],
  patch: ChatLog['patch'],
  choices: () => Promise<AudioChoices>,
  brand?: BrandWiring,
) {
  return async function applyUserMessage(id: string, msg: UserMessage): Promise<void> {
    if (msg.kind === 'text')
      return add(id, { type: 'text', id: randomUUID(), role: 'user', text: msg.text })
    if (msg.kind === 'form') {
      if (msg.formId === START_FORM_ID) {
        const kits = (await brand?.kits()) ?? []
        const next = settingsFromStartForm(
          await store.readSettings(id),
          msg.values,
          await choices(),
          kits,
        )
        await store.writeSettings(id, next)
        if (next.brandKitId) await brand?.attach(id, next.brandKitId)
      }
      return patch(id, msg.formId, { isSubmitted: true, values: msg.values })
    }
    if (msg.kind === 'choice') return patch(id, msg.choicesId, { selected: msg.selected })
    const [target, label] =
      msg.kind === 'result-decision' ? [msg.resultId, 'Draft'] : [msg.planId, 'Plan']
    await patch(id, target, { decision: msg.decision })
    if (msg.decision === 'approved') await store.appendDecision(id, `${label} approved`)
    else if (msg.note) await store.appendFeedback(id, msg.note)
  }
}
