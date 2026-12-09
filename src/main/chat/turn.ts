import { randomUUID } from 'node:crypto'
import type { AttachmentRef } from '@shared/attachments'
import { createToolHost } from '../agent/tools'
import type { createBuilder } from '../build/builder'
import { errorBlock, type createChatLog } from './log'
import { transcriptOf } from './prompt'
import { turnContext } from './turn-context'
import { createStreamBlocks } from './stream-blocks'
import { createGenerationSiteTool } from './site-brand'
import type { Deps } from './types'
import type { AudioChoices } from '../library/choices'

type Log = ReturnType<typeof createChatLog>

type TurnDeps = Pick<
  Deps,
  | 'store'
  | 'versions'
  | 'agent'
  | 'isReady'
  | 'brand'
  | 'research'
  | 'platform'
  | 'collectionName'
  | 'siteReader'
  | 'attachments'
> & {
  choices: () => Promise<AudioChoices>
  builder: ReturnType<typeof createBuilder>
  log: Pick<Log, 'add' | 'patch' | 'status' | 'live'>
  /** Messages waiting for the next turn, for the live activity line. */
  queued?: (id: string) => number
  running: Map<string, AbortController>
  lastPrompt: Map<string, { prompt: string; request?: string; attachments?: AttachmentRef[] }>
  isPlanApproved: (id: string) => Promise<boolean>
}

/** One agent turn: context, tools, then the event loop that writes the chat. */
export function createTurnRunner(d: TurnDeps) {
  const { store, versions, agent, builder, running, lastPrompt } = d
  const { add, patch, status, live } = d.log
  const choices = d.choices
  const { brand, research, platform, isReady, isPlanApproved, collectionName } = d
  async function runTurn(
    id: string,
    prompt: string,
    request?: string,
    rebuilt = false,
    attachments: AttachmentRef[] = [],
  ): Promise<void> {
    lastPrompt.set(id, { prompt, request, attachments })
    if (!(await isReady()))
      return add(
        id,
        errorBlock('Claude is not ready. Open the Claude status page to fix it, then retry.', true),
      )
    const generation = await store.get(id)
    if (!generation) return add(id, errorBlock('This generation no longer exists.', false))
    const ctrl = new AbortController()
    running.set(id, ctrl)
    const startedAt = Date.now()
    status(id, 'thinking', { kind: 'thinking', queued: d.queued?.(id) ?? 0 }, { startedAt })
    let outcome: 'done' | 'stopped' | 'failed' | undefined = 'done'
    const stream = createStreamBlocks({ add, patch, live, status }, id, () => d.queued?.(id) ?? 0)
    try {
      const sessionId = rebuilt ? undefined : generation.sessionId
      let images
      try {
        images =
          attachments.length > 0 ? await d.attachments?.modelImages(id, attachments) : undefined
      } catch (e) {
        outcome = 'failed'
        return await add(id, errorBlock(e instanceof Error ? e.message : 'An image failed.', true))
      }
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
        await platform?.guidance(generation.destination),
        generation.collectionId ? await collectionName?.(generation.collectionId) : undefined,
      )
      const siteBrand =
        d.siteReader && research
          ? createGenerationSiteTool({
              id,
              store,
              reader: d.siteReader,
              isResearchOn: () => research.isEnabled(id),
              isSource: (url) => research.isSource(id, url),
              noticeShown: async () =>
                (await store.readChat(id)).some((b) => b.type === 'research' && b.notice === true),
              add: (b) => add(id, b),
              patch: (blockId, p) => patch(id, blockId, p),
              signal: ctrl.signal,
            })
          : undefined
      const tools = createToolHost({
        patch: (blockId, p) => patch(id, blockId, p),
        siteBrand,
        attachments: d.attachments,
        generationId: id,
        store,
        emit: (b) => add(id, b),
        build: builder.session(id, () => isPlanApproved(id), request, {
          signal: ctrl.signal,
          onProgress: (label) =>
            status(id, 'thinking', { kind: 'tool', label, queued: d.queued?.(id) ?? 0 }),
        }),
        audioChoices: choices,
        brand,
        platform: platform?.tools(generation.destination),
        research: research?.tools(id, {
          add: (b) => add(id, b),
          patch: (blockId, p) => patch(id, blockId, p),
          signal: ctrl.signal,
        }),
      })
      const transcript = sessionId ? undefined : transcriptOf(await store.readChat(id))
      for await (const e of agent.runTurn({
        prompt,
        images,
        context,
        transcript,
        sessionId,
        workingDir: store.folder(id),
        signal: ctrl.signal,
        tools,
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
          outcome = undefined // the rebuilt turn reports itself
          return runTurn(id, prompt, request, true, attachments)
        } else {
          outcome = 'failed'
          await add(id, errorBlock(e.message, true))
        }
      }
    } finally {
      await stream.finish()
      const endedAt = Date.now()
      if (outcome)
        await add(id, { type: 'turn', id: randomUUID(), startedAt, endedAt, state: outcome })
      running.delete(id)
      status(id, 'idle', undefined, { startedAt, endedAt })
    }
  }
  return runTurn
}
