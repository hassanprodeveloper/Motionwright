import { randomUUID } from 'node:crypto'
import type { AttachmentRef } from '@shared/attachments'
import type { MessageBlock } from '@shared/blocks'
import { createInbox } from '../chat/inbox'
import { createChatLog, errorBlock } from '../chat/log'
import { transcriptOf } from '../chat/prompt'
import { createSend } from '../chat/send'
import { createStreamBlocks } from '../chat/stream-blocks'
import type { ChatService } from '../chat/types'
import { createBrandApply } from './apply'
import type { BrandChatDeps as Deps } from './chat-types'

/** The chat of a brand kit session: the same blocks, log, queue and Agent port as a generation chat (spec 012, 048). */
export type BrandChat = Pick<
  ChatService,
  'open' | 'history' | 'send' | 'retry' | 'cancel' | 'cancelQueued' | 'isBusy'
>

type Last = { prompt: string; attachments: AttachmentRef[] }

export function createBrandChat(d: Deps): BrandChat {
  const { store, agent } = d
  const log = createChatLog(store, d.emit)
  const { add, patch, status, live } = log
  const running = new Map<string, AbortController>()
  const last = new Map<string, Last>()
  const history = (id: string): Promise<MessageBlock[]> => store.readChat(id)

  async function runTurn(
    id: string,
    prompt: string,
    attachments: AttachmentRef[] = [],
    rebuilt = false,
  ): Promise<void> {
    last.set(id, { prompt, attachments })
    if (!(await d.isReady()))
      return add(
        id,
        errorBlock('Claude is not ready. Open the Claude status page to fix it, then retry.', true),
      )
    const session = await store.get(id)
    if (!session) return add(id, errorBlock('This draft no longer exists.', false))
    const ctrl = new AbortController()
    running.set(id, ctrl)
    const startedAt = Date.now()
    const queued = (): number => inbox.count(id)
    status(id, 'thinking', { kind: 'thinking', queued: queued() }, { startedAt })
    let outcome: 'done' | 'stopped' | 'failed' | undefined = 'done'
    const stream = createStreamBlocks({ add, patch, status, live }, id, queued)
    try {
      const sessionId = rebuilt ? undefined : session.sessionId
      const images = attachments.length
        ? await d.attachments?.modelImages(id, attachments)
        : undefined
      for await (const e of agent.runTurn({
        prompt,
        images,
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
        } else if (e.code === 'cancelled') {
          outcome = 'stopped'
          break
        } else if (e.code === 'session-lost' && !rebuilt) {
          await store.saveSessionId(id, undefined)
          running.delete(id)
          outcome = undefined
          return runTurn(id, prompt, attachments, true)
        } else {
          outcome = 'failed'
          await add(id, errorBlock(e.message, true))
        }
      }
    } catch (e) {
      outcome = 'failed'
      await add(id, errorBlock(e instanceof Error ? e.message : 'The turn failed.', true))
    } finally {
      await stream.finish()
      const endedAt = Date.now()
      if (outcome)
        await add(id, { type: 'turn', id: randomUUID(), startedAt, endedAt, state: outcome })
      running.delete(id)
      status(id, 'idle', undefined, { startedAt, endedAt })
    }
  }

  const inbox = createInbox({
    run: (id, prompt, _request, refs) => runTurn(id, prompt, refs),
    onChange: (id, change) => log.queueChange(id, change),
  })
  const apply = createBrandApply(store, add, patch)
  const send = createSend({
    history,
    patch,
    apply: async (id, m, refs) => {
      const ok = await apply(id, m, refs)
      if (ok && refs?.length) await d.onImages?.(id, refs)
      return ok
    },
    resolveAttachments: d.attachments && ((id, ids) => d.attachments!.resolve(id, ids)),
    hasVersion: () => Promise.resolve(false),
    inbox,
    isBusy: (id) => running.has(id),
    canInterrupt: (id) => running.has(id),
    interrupt: (id) => running.get(id)?.abort(),
    finalRender: () => Promise.resolve(),
  })

  return {
    history,
    open: history,
    send,
    cancelQueued: (id, queuedId) => void inbox.cancel(id, queuedId),
    retry: async (id) => {
      if (running.has(id)) throw new Error('A turn is already running for this draft')
      const prev = last.get(id)
      if (prev) await runTurn(id, prev.prompt, prev.attachments)
    },
    cancel: (id) => {
      inbox.clear(id)
      running.get(id)?.abort()
    },
    isBusy: (id) => running.has(id),
  }
}
