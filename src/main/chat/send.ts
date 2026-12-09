import type { MessageBlock, UserMessage } from '@shared/blocks'
import type { createInbox } from './inbox'
import type { ChatLog } from './log'
import { describeUserMessage, requestOf } from './prompt'
import { supersededNote, supersedeOpen } from './supersede'

const STEER_NOTE =
  '[The user sent this message while you were working. It replaces your current step; keep what you already did and follow the message.]\n'

type Deps = {
  history: (id: string) => Promise<MessageBlock[]>
  patch: ChatLog['patch']
  /** Records the message in the chat; false when the app refused it. */
  apply: (id: string, m: UserMessage) => Promise<boolean | void>
  hasVersion: (id: string) => Promise<boolean>
  inbox: ReturnType<typeof createInbox>
  isBusy: (id: string) => boolean
  /** True while a render or export runs, which a chat line must never kill. */
  isWorking: (id: string) => boolean
  isTurnRunning: (id: string) => boolean
  interrupt: (id: string) => void
  finalRender: (id: string) => Promise<void>
}

/**
 * The one way a user message enters the chat (spec 024). Forms never block: a typed message answers them.
 * While the agent only thinks, talks or researches, a new message interrupts it (the session resumes with
 * the message). While a render or export runs, the message is saved and runs as the next turn.
 */
export function createSend(d: Deps) {
  return async (id: string, message: UserMessage): Promise<void> => {
    const active = d.isBusy(id) || d.inbox.isPumping(id)
    if (active && message.kind !== 'text')
      throw new Error('A turn is already running for this generation')
    const blocks = await d.history(id)
    const answered =
      message.kind === 'text' ? await supersedeOpen({ readChat: d.history }, d.patch, id) : []
    if ((await d.apply(id, message)) === false) return
    if (message.kind === 'result-decision' && message.decision === 'approved')
      return d.finalRender(id)
    const request = (await d.hasVersion(id)) ? requestOf(message) : undefined
    const steer = active && d.isTurnRunning(id) && !d.isWorking(id)
    d.inbox.push(id, {
      prompt:
        (steer ? STEER_NOTE : '') + supersededNote(answered) + describeUserMessage(message, blocks),
      request,
    })
    if (steer) d.interrupt(id)
    if (!active) await d.inbox.pump(id)
  }
}
