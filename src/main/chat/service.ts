import { randomUUID } from 'node:crypto'
import type { AttachmentRef } from '@shared/attachments'
import type { MessageBlock } from '@shared/blocks'
import { createBuilder } from '../build/builder'
import { createTurnRunner } from './turn'
import { createChatLog } from './log'
import { createApply } from './apply'
import { createOpener } from './open'
import { createRollback } from './rollback'
import { createRefreshVoiceover } from './refresh-voiceover'
import type { ChatService, Deps } from './types'
import { displayName, emptyChoices } from '../library/choices'
import { createInbox } from './inbox'
import { createSend } from './send'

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
  attachments,
}: Deps): ChatService {
  const history = (id: string): Promise<MessageBlock[]> => store.readChat(id)
  const choices = audio?.choices ?? (async () => emptyChoices)
  const running = new Map<string, AbortController>()
  const lastPrompt = new Map<
    string,
    { prompt: string; request?: string; attachments?: AttachmentRef[] }
  >()
  /** Generations whose current work is a render with no agent turn (final, retry, refresh). */
  const renderOnlyIds = new Set<string>()

  const { add, patch, live, status, queueChange } = createChatLog(store, emit)
  const open = createOpener({
    store,
    brand,
    choices,
    add,
    history,
    builder: () => builder,
    settleVoice: audio?.jobs?.settle,
  })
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
    attachments,
    builder,
    log: { add, patch, status, live },
    queued: (id) => inbox.count(id),
    running,
    lastPrompt,
    isPlanApproved,
  })

  const inbox = createInbox({
    run: (id, prompt, request, refs) => runTurn(id, prompt, request, false, refs),
    onChange: (id, change) => queueChange(id, change),
  })

  /** Runs a render that needs no agent turn (final, retry) while the chat shows it is busy. */
  async function renderOnly(id: string, work: () => Promise<unknown>): Promise<void> {
    running.set(id, new AbortController())
    renderOnlyIds.add(id)
    status(id, 'thinking')
    try {
      await work()
    } finally {
      renderOnlyIds.delete(id)
      running.delete(id)
      status(id, 'idle')
    }
    await inbox.pump(id) // a message typed during the render runs now
  }
  const send = createSend({
    history,
    patch,
    apply: applyUserMessage,
    resolveAttachments: attachments && ((id, ids) => attachments.resolve(id, ids)),
    hasVersion: async (id) => Boolean(await versions.current(id)),
    inbox,
    isBusy,
    canInterrupt: (id) => running.has(id) && !renderOnlyIds.has(id),
    interrupt: (id) => {
      running.get(id)?.abort()
      builder.cancel(id) // a draft render of the stopped turn stops with it
    },
    finalRender: (id) => renderOnly(id, () => builder.final(id)),
  })
  const refreshVoiceover = createRefreshVoiceover({
    store,
    versions,
    audio,
    builder: () => builder,
    isBusy,
    whileBusy: (id, work) => renderOnly(id, work),
    failBlock: (id, blockId) => patch(id, blockId, { state: 'failed', label: '' }),
  })
  audio?.jobs?.attach({
    add,
    patch,
    notify: (id, text) => {
      inbox.push(id, {
        id: randomUUID(),
        at: Date.now(),
        text,
        mode: 'queue',
        silent: true,
        prepare: async () => ({ prompt: text }),
      })
      if (!isBusy(id) && !inbox.isPumping(id)) void inbox.pump(id)
    },
  })
  const retryRender = async (id: string): Promise<void> => {
    if (running.has(id)) throw new Error('A turn is already running for this generation')
    await renderOnly(id, async () => builder.retry(id, await history(id)))
  }

  return {
    history,
    open,
    send,
    cancelQueued: (id, queuedId) => void inbox.cancel(id, queuedId),
    retry: async (id) => {
      if (running.has(id)) throw new Error('A turn is already running for this generation')
      if (builder.hasRetry(id)) return retryRender(id)
      const last = lastPrompt.get(id)
      if (last) await runTurn(id, last.prompt, last.request, false, last.attachments)
    },
    retryRender,
    refreshVoiceover,
    cancelVoiceover: (id) => audio?.jobs?.cancel(id) ?? false,
    rollback,
    isBusy,
    cancel: (id) => {
      inbox.clear(id)
      running.get(id)?.abort()
      builder.cancel(id)
    },
  }
}
