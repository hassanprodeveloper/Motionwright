import { randomUUID } from 'node:crypto'
import type { MessageBlock } from '@shared/blocks'
import { createToolHost } from '../agent/tools'
import { createBuilder } from '../build/builder'
import { turnContext } from './turn-context'
import { createChatLog, errorBlock } from './log'
import { createApply } from './apply'
import { createRollback } from './rollback'
import type { ChatService, Deps } from './types'
import { describeUserMessage, requestOf, transcriptOf } from './prompt'
import { displayName, emptyChoices } from '../library/choices'
import { startForm } from './start-form'

export function createChatService({
  store,
  agent,
  isReady,
  emit,
  versions,
  queue,
  guards,
  audio,
  brand,
  research,
}: Deps): ChatService {
  const choices = audio?.choices ?? (async () => emptyChoices)
  const running = new Map<string, AbortController>()
  const opening = new Map<string, Promise<MessageBlock[]>>()
  const openOnce = async (id: string) => {
    if ((await history(id)).length === 0)
      await add(id, startForm(await choices(), (await brand?.kits()) ?? []))
    await builder.interrupt(id, await history(id))
    return history(id)
  }
  const lastPrompt = new Map<string, { prompt: string; request?: string }>()

  const { add, patch, live, status } = createChatLog(store, emit)
  const applyUserMessage = createApply(store, add, patch, choices, brand)
  const builder = createBuilder({
    generations: store,
    versions,
    queue,
    guards,
    add,
    patch,
    live,
    audio: audio?.tools,
    audioNames: async (id) => {
      const settings = await store.readSettings(id)
      const c = await choices()
      return {
        voice: displayName(c, 'voice', settings.voice),
        music: displayName(c, 'music', settings.music),
      }
    },
  })
  const isBusy = (id: string): boolean => running.has(id) || queue.isBusy(id)
  const rollback = createRollback({ store, versions, log: { add, patch }, isBusy })
  const isPlanApproved = async (id: string): Promise<boolean> =>
    (await history(id)).some((b) => b.type === 'plan' && b.decision === 'approved')

  async function runTurn(
    id: string,
    prompt: string,
    request?: string,
    rebuilt = false,
  ): Promise<void> {
    lastPrompt.set(id, { prompt, request })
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
      const context = await turnContext(
        store,
        versions,
        generation,
        !sessionId,
        await choices(),
        research && {
          enabled: await research.isEnabled(id),
          recentQueries: await research.recentQueries(id),
        },
      )
      const tools = createToolHost({
        generationId: id,
        store,
        emit: (b) => add(id, b),
        build: builder.session(id, () => isPlanApproved(id), request),
        audioChoices: choices,
        brand,
        research: research?.tools(id, {
          add: (b) => add(id, b),
          patch: (blockId, p) => patch(id, blockId, p),
          signal: ctrl.signal,
        }),
      })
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
          return runTurn(id, prompt, request, true)
        } else await add(id, errorBlock(e.message, true))
      }
    } finally {
      running.delete(id)
      status(id, 'idle')
    }
  }

  /** Runs a render that needs no agent turn (final, retry) while the chat shows it is busy. */
  async function renderOnly(id: string, work: () => Promise<unknown>): Promise<void> {
    running.set(id, new AbortController())
    status(id, 'thinking')
    try {
      await work()
    } finally {
      running.delete(id)
      status(id, 'idle')
    }
  }
  const retryRender = async (id: string): Promise<void> => {
    if (running.has(id)) throw new Error('A turn is already running for this generation')
    await renderOnly(id, async () => builder.retry(id, await history(id)))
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
      if ((await applyUserMessage(id, message)) === false) return
      if (message.kind === 'result-decision' && message.decision === 'approved')
        return renderOnly(id, () => builder.final(id))
      const request = (await versions.current(id)) ? requestOf(message) : undefined
      await runTurn(id, describeUserMessage(message, blocks), request)
    },
    retry: async (id) => {
      if (running.has(id)) throw new Error('A turn is already running for this generation')
      if (builder.hasRetry(id)) return retryRender(id)
      const last = lastPrompt.get(id)
      if (last) await runTurn(id, last.prompt, last.request)
    },
    retryRender,
    rollback,
    isBusy,
    cancel: (id) => {
      running.get(id)?.abort()
      builder.cancel(id)
    },
  }
}
