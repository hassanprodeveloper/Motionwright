import { randomUUID } from 'node:crypto'
import type { MessageBlock, UserMessage } from '@shared/blocks'
import type { ChatEvent } from '@shared/chat'
import type { Agent } from '../agent/port'
import { createToolHost } from '../agent/tools'
import { buildContext } from '../generations/context'
import type { GenerationStore } from '../generations/store'
import { describeUserMessage, transcriptOf } from './prompt'
import { START_FORM_ID, settingsFromStartForm, startForm } from './start-form'

export type ChatService = {
  open: (id: string) => Promise<MessageBlock[]>
  history: (id: string) => Promise<MessageBlock[]>
  send: (id: string, message: UserMessage) => Promise<void>
  retry: (id: string) => Promise<void>
  cancel: (id: string) => void
}

type Deps = {
  store: GenerationStore
  agent: Agent
  /** True when the Claude CLI is installed, current and signed in. */
  isReady: () => Promise<boolean>
  emit: (event: ChatEvent) => void
}

export function createChatService({ store, agent, isReady, emit }: Deps): ChatService {
  const running = new Map<string, AbortController>()
  const opening = new Map<string, Promise<MessageBlock[]>>()
  const openOnce = async (id: string) => {
    if ((await history(id)).length === 0) await add(id, startForm())
    return history(id)
  }
  const lastPrompt = new Map<string, string>()

  const add = async (id: string, block: MessageBlock): Promise<void> => {
    await store.appendChat(id, { op: 'add', block })
    emit({ type: 'block', generationId: id, block })
  }
  const patch = async (id: string, blockId: string, p: Record<string, unknown>): Promise<void> => {
    await store.appendChat(id, { op: 'patch', id: blockId, patch: p })
    emit({ type: 'patch', generationId: id, id: blockId, patch: p })
  }
  const status = (id: string, s: 'idle' | 'thinking'): void =>
    emit({ type: 'status', generationId: id, status: s })
  const errorBlock = (message: string, canRetry: boolean): MessageBlock => ({
    type: 'error',
    id: randomUUID(),
    message,
    canRetry,
  })

  async function runTurn(id: string, prompt: string, rebuilt = false): Promise<void> {
    lastPrompt.set(id, prompt)
    if (!(await isReady()))
      return add(
        id,
        errorBlock('Claude is not ready. Open the Claude status page to fix it, then retry.', true),
      )
    const generation = await store.get(id)
    if (!generation) return add(id, errorBlock('This generation no longer exists.', false))
    const ctrl = new AbortController()
    running.set(id, ctrl)
    status(id, 'thinking')
    try {
      const sessionId = rebuilt ? undefined : generation.sessionId
      const context = buildContext({
        generation,
        settings: await store.readSettings(id),
        brief: await store.readBrief(id),
        decisions: await store.readDecisions(id),
        feedback: await store.readFeedback(id),
      })
      const tools = createToolHost({ generationId: id, store, emit: (b) => add(id, b) })
      const transcript = sessionId ? undefined : transcriptOf(await store.readChat(id))
      for await (const e of agent.runTurn({
        prompt,
        context,
        transcript,
        sessionId,
        workingDir: store.folder(id),
        signal: ctrl.signal,
        tools,
      })) {
        if (e.type === 'text')
          await add(id, { type: 'text', id: randomUUID(), role: 'agent', text: e.text })
        else if (e.type === 'done') {
          if (e.sessionId) await store.saveSessionId(id, e.sessionId)
        } else if (e.code === 'cancelled') break
        else if (e.code === 'session-lost' && !rebuilt) {
          await store.saveSessionId(id, undefined)
          running.delete(id)
          return runTurn(id, prompt, true)
        } else await add(id, errorBlock(e.message, true))
      }
    } finally {
      running.delete(id)
      status(id, 'idle')
    }
  }

  async function applyUserMessage(id: string, msg: UserMessage): Promise<void> {
    if (msg.kind === 'text')
      return add(id, { type: 'text', id: randomUUID(), role: 'user', text: msg.text })
    if (msg.kind === 'form') {
      if (msg.formId === START_FORM_ID)
        await store.writeSettings(
          id,
          settingsFromStartForm(await store.readSettings(id), msg.values),
        )
      return patch(id, msg.formId, { isSubmitted: true, values: msg.values })
    }
    if (msg.kind === 'choice') return patch(id, msg.choicesId, { selected: msg.selected })
    if (msg.kind === 'result-decision')
      return patch(id, msg.resultId, { decision: msg.decision })
    await patch(id, msg.planId, { decision: msg.decision })
    if (msg.decision === 'approved') await store.appendDecision(id, 'Plan approved')
    else if (msg.note) await store.appendFeedback(id, msg.note)
  }

  const history = (id: string): Promise<MessageBlock[]> => store.readChat(id)

  return {
    history,
    open: (id) => {
      // Two quick opens (React strict mode, a double click) must not both see an empty chat.
      const pending = opening.get(id) ?? openOnce(id).finally(() => opening.delete(id))
      opening.set(id, pending)
      return pending
    },
    send: async (id, message) => {
      if (running.has(id)) throw new Error('A turn is already running for this generation')
      const blocks = await history(id)
      await applyUserMessage(id, message)
      await runTurn(id, describeUserMessage(message, blocks))
    },
    retry: async (id) => {
      if (running.has(id)) throw new Error('A turn is already running for this generation')
      const prompt = lastPrompt.get(id)
      if (prompt) await runTurn(id, prompt)
    },
    cancel: (id) => running.get(id)?.abort(),
  }
}
