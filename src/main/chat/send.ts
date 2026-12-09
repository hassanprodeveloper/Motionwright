import { randomUUID } from 'node:crypto'
import type { MessageBlock, UserMessage } from '@shared/blocks'
import type { SendMode } from '@shared/blocks-stream'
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
  /** True while an agent turn (not a stand-alone render) runs and may be stopped to send now. */
  canInterrupt: (id: string) => boolean
  interrupt: (id: string) => void
  finalRender: (id: string) => Promise<void>
}

/**
 * The one way a user message enters the chat (spec 024). Forms never block: a typed message answers them.
 * Typed text while the agent works waits as a queued message (default) and runs as the next turn, or, with
 * mode 'interrupt', stops the running turn and runs now. It becomes a transcript line when it is delivered.
 */
export function createSend(d: Deps) {
  return async (id: string, message: UserMessage, mode: SendMode = 'queue'): Promise<void> => {
    const active = d.isBusy(id) || d.inbox.isPumping(id)
    if (message.kind !== 'text') {
      if (active) throw new Error('A turn is already running for this generation')
      const blocks = await d.history(id)
      if ((await d.apply(id, message)) === false) return
      if (message.kind === 'result-decision' && message.decision === 'approved')
        return d.finalRender(id)
      const request = (await d.hasVersion(id)) ? requestOf(message) : undefined
      d.inbox.push(id, {
        id: randomUUID(),
        at: Date.now(),
        text: '',
        mode,
        silent: true,
        prepare: async () => ({ prompt: describeUserMessage(message, blocks), request }),
      })
      return d.inbox.pump(id)
    }
    const steer = active && mode === 'interrupt' && d.canInterrupt(id)
    d.inbox.push(id, {
      id: randomUUID(),
      at: Date.now(),
      text: message.text,
      mode,
      silent: !active, // delivered at once: it never shows in the queue
      prepare: async () => {
        const answered = await supersedeOpen({ readChat: d.history }, d.patch, id)
        await d.apply(id, message)
        const request = (await d.hasVersion(id)) ? requestOf(message) : undefined
        return {
          prompt: (steer ? STEER_NOTE : '') + supersededNote(answered) + message.text,
          request,
        }
      },
    })
    if (steer) d.interrupt(id)
    if (!active) await d.inbox.pump(id)
  }
}
