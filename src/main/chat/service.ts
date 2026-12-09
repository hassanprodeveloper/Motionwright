import type { MessageBlock } from '@shared/blocks'
import { createBuilder } from '../build/builder'
import { createTurnRunner } from './turn'
import { createChatLog } from './log'
import { createApply } from './apply'
import { createOpener } from './open'
import { createRollback } from './rollback'
import { createRefreshVoiceover } from './refresh-voiceover'
import type { ChatService, Deps } from './types'
import { describeUserMessage, requestOf } from './prompt'
import { displayName, emptyChoices } from '../library/choices'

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
  platform,
  collectionName,
  siteReader,
}: Deps): ChatService {
  const history = (id: string): Promise<MessageBlock[]> => store.readChat(id)
  const choices = audio?.choices ?? (async () => emptyChoices)
  const running = new Map<string, AbortController>()
  const lastPrompt = new Map<string, { prompt: string; request?: string }>()

  const { add, patch, live, status } = createChatLog(store, emit)
  const open = createOpener({ store, brand, choices, add, history, builder: () => builder })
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
    platform,
    collectionName,
    siteReader,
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
  const refreshVoiceover = createRefreshVoiceover({
    store,
    versions,
    audio,
    builder: () => builder,
    isBusy,
    whileBusy: (id, work) => renderOnly(id, work),
    failBlock: (id, blockId) => patch(id, blockId, { state: 'failed', label: '' }),
  })
  const retryRender = async (id: string): Promise<void> => {
    if (running.has(id)) throw new Error('A turn is already running for this generation')
    await renderOnly(id, async () => builder.retry(id, await history(id)))
  }

  return {
    history,
    open,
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
    refreshVoiceover,
    rollback,
    isBusy,
    cancel: (id) => {
      running.get(id)?.abort()
      builder.cancel(id)
    },
  }
}
