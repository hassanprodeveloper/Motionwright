import { randomUUID } from 'node:crypto'
import type { MessageBlock } from '@shared/blocks'
import { appliedNotice } from '../brief/apply'
import { createBuilder } from '../build/builder'
import { createTurnRunner } from './turn'
import { createChatLog } from './log'
import { createApply } from './apply'
import { createRollback } from './rollback'
import type { ChatService, Deps } from './types'
import { describeUserMessage, requestOf } from './prompt'
import { displayName, emptyChoices } from '../library/choices'
import { readPreset } from '../presets/snapshot'
import { takeNotice } from '../collections/notice'
import { startForm } from './start-form'

export function createChatService({
  store,
  agent,
  isReady,
  emit,
  versions,
  queue,
  stills,
  guards,
  audio,
  brand,
  research,
  collectionName,
}: Deps): ChatService {
  const choices = audio?.choices ?? (async () => emptyChoices)
  const running = new Map<string, AbortController>()
  const opening = new Map<string, Promise<MessageBlock[]>>()
  const openOnce = async (id: string) => {
    if ((await history(id)).length === 0) {
      const generation = await store.get(id)
      const preset = generation && (await readPreset(store.folder(id), generation.destination))
      await add(
        id,
        startForm(
          await choices(),
          (await brand?.kits()) ?? [],
          generation?.kind,
          preset,
          generation?.collectionId ? (await store.readSettings(id)).brandKitId : null,
        ),
      )
      const notice = await takeNotice(store.folder(id))
      if (notice) await add(id, { type: 'text', id: randomUUID(), role: 'agent', text: notice })
      const line =
        generation && (await appliedNotice(store.folder(id), await choices(), generation.kind))
      if (line) await add(id, { type: 'text', id: randomUUID(), role: 'agent', text: line })
    }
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
    stills,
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
  const isBusy = (id: string): boolean =>
    running.has(id) || queue.isBusy(id) || (stills?.isBusy(id) ?? false)
  const rollback = createRollback({ store, versions, log: { add, patch }, isBusy })
  const isPlanApproved = async (id: string): Promise<boolean> =>
    (await history(id)).some((b) => b.type === 'plan' && b.decision === 'approved')

  const runTurn = createTurnRunner({
    store,
    versions,
    agent,
    isReady,
    choices,
    brand,
    research,
    collectionName,
    builder,
    log: { add, patch, status },
    running,
    lastPrompt,
    isPlanApproved,
  })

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
