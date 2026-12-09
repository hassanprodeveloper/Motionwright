import { randomUUID } from 'node:crypto'
import type { MessageBlock, UserMessage } from '@shared/blocks'
import type { ChatEvent } from '@shared/chat'
import type { Agent, ToolHost } from '../agent/port'
import { errorBlock, createChatLog } from '../chat/log'
import { describeUserMessage, transcriptOf } from '../chat/prompt'
import { createStreamBlocks } from '../chat/stream-blocks'
import type { ChatService } from '../chat/types'
import type { BrandSessionStore } from './store'

export const START_ID = 'brand-start'

/** The chat of a brand kit session: the same blocks, log format and Agent port as a generation chat (spec 012). */
export type BrandChat = Pick<
  ChatService,
  'open' | 'history' | 'send' | 'retry' | 'cancel' | 'isBusy'
>

type Deps = {
  store: BrandSessionStore
  agent: Agent
  isReady: () => Promise<boolean>
  emit: (event: ChatEvent) => void
  context: (id: string) => Promise<string>
  tools: (
    id: string,
    io: {
      add: (b: MessageBlock) => Promise<void>
      patch: (blockId: string, p: Record<string, unknown>) => Promise<void>
      signal: AbortSignal
    },
  ) => Pick<ToolHost, 'call'>
}

const startForm = (kit: boolean): MessageBlock => ({
  type: 'form',
  id: START_ID,
  title: kit ? 'What would you like to improve?' : 'Tell me about the brand',
  fields: [
    {
      kind: 'textarea',
      name: 'description',
      label: 'Describe the brand or what to change',
      placeholder: 'A cosy neighbourhood bakery, warm and friendly',
    },
    {
      kind: 'text',
      name: 'website',
      label: 'Website address (optional)',
      placeholder: 'https://example.com',
    },
  ],
  submitLabel: 'Start',
  isSubmitted: false,
})

export function createBrandChat(d: Deps): BrandChat {
  const { store, agent } = d
  const { add, patch, status, live } = createChatLog(store, d.emit)
  const running = new Map<string, AbortController>()
  const opening = new Map<string, Promise<MessageBlock[]>>()
  const last = new Map<string, string>()
  const history = (id: string): Promise<MessageBlock[]> => store.readChat(id)

  async function runTurn(id: string, prompt: string, rebuilt = false): Promise<void> {
    last.set(id, prompt)
    if (!(await d.isReady()))
      return add(
        id,
        errorBlock('Claude is not ready. Open the Claude status page to fix it, then retry.', true),
      )
    const session = await store.get(id)
    if (!session) return add(id, errorBlock('This draft no longer exists.', false))
    const ctrl = new AbortController()
    running.set(id, ctrl)
    status(id, 'thinking')
    const stream = createStreamBlocks({ add, patch, status, live }, id)
    try {
      const sessionId = rebuilt ? undefined : session.sessionId
      for await (const e of agent.runTurn({
        prompt,
        context: await d.context(id),
        transcript: sessionId ? undefined : transcriptOf(await history(id)),
        sessionId,
        workingDir: store.folder(id),
        signal: ctrl.signal,
        scope: 'brand-kit',
        tools: d.tools(id, {
          add: (b) => add(id, b),
          patch: (bid, p) => patch(id, bid, p),
          signal: ctrl.signal,
        }),
      })) {
        if (e.type !== 'done' && e.type !== 'error') {
          await stream.handle(e)
          continue
        }
        if (e.type === 'done') {
          if (e.sessionId) await store.saveSessionId(id, e.sessionId)
        } else if (e.code === 'cancelled') break
        else if (e.code === 'session-lost' && !rebuilt) {
          await store.saveSessionId(id, undefined)
          running.delete(id)
          return runTurn(id, prompt, true)
        } else await add(id, errorBlock(e.message, true))
      }
    } finally {
      await stream.finish()
      running.delete(id)
      status(id, 'idle')
    }
  }

  async function openOnce(id: string): Promise<MessageBlock[]> {
    if ((await history(id)).length === 0)
      await add(id, startForm(Boolean((await store.get(id))?.kitId)))
    return history(id)
  }

  return {
    history,
    open: (id) => {
      const pending = opening.get(id) ?? openOnce(id).finally(() => opening.delete(id))
      opening.set(id, pending)
      return pending
    },
    send: async (id, message: UserMessage) => {
      if (running.has(id)) throw new Error('A turn is already running for this draft')
      const blocks = await history(id)
      if (message.kind === 'text')
        await add(id, { type: 'text', id: randomUUID(), role: 'user', text: message.text })
      else if (message.kind === 'form')
        await patch(id, message.formId, { isSubmitted: true, values: message.values })
      else if (message.kind === 'choice')
        await patch(id, message.choicesId, { selected: message.selected })
      else return
      await runTurn(id, describeUserMessage(message, blocks))
    },
    retry: async (id) => {
      if (running.has(id)) throw new Error('A turn is already running for this draft')
      const prompt = last.get(id)
      if (prompt) await runTurn(id, prompt)
    },
    cancel: (id) => running.get(id)?.abort(),
    isBusy: (id) => running.has(id),
  }
}
