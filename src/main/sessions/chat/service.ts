import type { UserMessage } from '@shared/chat-blocks'
import type { SendMode } from '@shared/blocks-stream'
import type { ChatOpened } from '@shared/ipc/harness/contract-chat'
import type { ChatLog, TurnRunner } from '../../harness/ports'
import type { HarnessEventBus } from '../../harness/events'
import type { SessionStore } from '../store'
import { SessionErrors, type ImageCheck, type MentionCheck } from '../types'
import { promptFor } from './prompt'
import { canRetry, checkText, findOutput, findPlan, findQuestions } from './validate'

export type ChatServiceDeps = {
  store: Pick<SessionStore, 'get'>
  turns: TurnRunner
  chat: ChatLog
  /** `lastQueue` for the queue shown on open, `currentSeq` for lastSeq. */
  bus: Pick<HarnessEventBus, 'lastQueue' | 'currentSeq'>
  elements: MentionCheck
  images: ImageCheck
}

/** A session's chat over IPC (spec 050 AC-23..AC-28). Every method refuses unknown sessions. */
export type ChatService = {
  /**
   * `chat.read` blocks, `lastSeq = max(read lastSeq, bus.currentSeq(id))` so live-only events (transient
   * patches, status, queue) never look like a gap and cause a reload loop, `bus.lastQueue`,
   * `turns.isRunning`.
   */
  open: (id: string) => Promise<ChatOpened>
  /**
   * Returns once the message is accepted, never when the turn ends.
   * text → checkText (mentions via `elements.get`, images via `images`) then
   * `turns.send(id, { text, imageIds, mentions }, mode)`; the TurnRunner writes the user block when it
   * delivers the message. questions / plan-decision / output-decision → find the block, saved
   * `chat.patch` (answers / decision), then `turns.send(id, { text: promptFor(...) }, mode)`. That
   * prompt is short and readable ("Answered “Style”: Bold"), so the user block W1 writes on delivery
   * doubles as the summary; W4 writes no extra block (no duplicate).
   */
  send: (id: string, message: UserMessage, mode: SendMode) => Promise<void>
  /** Unknown session → SessionErrors.missing (also for cancel and retry). */
  cancelQueued: (id: string, queuedId: string) => Promise<void>
  cancel: (id: string) => Promise<void>
  /** Refused with SessionErrors.nothingToRetry unless `canRetry`; else `turns.retry`. */
  retry: (id: string) => Promise<void>
}

export function createChatService(deps: ChatServiceDeps): ChatService {
  const { turns, chat } = deps
  const known = async (id: string): Promise<void> => {
    if (!(await deps.store.get(id))) throw new Error(SessionErrors.missing)
  }

  /** Saves the decision patch on the block, then sends the readable prompt. */
  const decide = async (
    id: string,
    message: Exclude<UserMessage, { kind: 'text' }>,
    mode: SendMode,
  ): Promise<void> => {
    const { blocks } = await chat.read(id)
    const block =
      message.kind === 'questions'
        ? findQuestions(blocks, message)
        : message.kind === 'plan-decision'
          ? findPlan(blocks, message)
          : findOutput(blocks, message)
    const patch =
      message.kind === 'questions' ? { answers: message.answers } : { decision: message.decision }
    await chat.patch(id, block.id, patch)
    await turns.send(id, { text: promptFor(message, block) }, mode)
  }

  return {
    open: async (id) => {
      await known(id)
      const read = await chat.read(id)
      return {
        blocks: read.blocks,
        lastSeq: Math.max(read.lastSeq, deps.bus.currentSeq(id)),
        queue: deps.bus.lastQueue(id),
        isRunning: turns.isRunning(id),
      }
    },
    send: async (id, message, mode) => {
      await known(id)
      if (message.kind !== 'text') return decide(id, message, mode)
      await checkText(id, message, { elements: deps.elements, images: deps.images })
      await turns.send(
        id,
        {
          text: message.text,
          ...(message.attachments?.length ? { imageIds: message.attachments } : {}),
          ...(message.mentions?.length ? { mentions: message.mentions } : {}),
        },
        mode,
      )
    },
    cancelQueued: async (id, queuedId) => {
      await known(id)
      await turns.cancelQueued(id, queuedId)
    },
    cancel: async (id) => {
      await known(id)
      await turns.cancel(id)
    },
    retry: async (id) => {
      await known(id)
      if (!canRetry((await chat.read(id)).blocks)) throw new Error(SessionErrors.nothingToRetry)
      await turns.retry(id)
    },
  }
}
