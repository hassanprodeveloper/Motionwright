import type { UserMessage } from '@shared/chat-blocks'
import type { SendMode } from '@shared/blocks-stream'
import type { ChatOpened } from '@shared/ipc/harness/contract-chat'
import type { ChatLog, TurnRunner } from '../../harness/ports'
import type { HarnessEventBus } from '../../harness/events'
import { notImplemented } from '../../harness/not-implemented'
import type { SessionStore } from '../store'
import type { ImageCheck, MentionCheck } from '../types'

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
  const todo = (what: string) => (): never => notImplemented(`chat.${what}`)
  void deps
  return {
    open: todo('open'),
    send: todo('send'),
    cancelQueued: todo('cancelQueued'),
    cancel: todo('cancel'),
    retry: todo('retry'),
  }
}
