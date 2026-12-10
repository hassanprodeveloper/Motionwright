import type { ChatBlock } from '@shared/chat-blocks'
import type { SessionEvent } from '@shared/session-events'
import type { ChatLog, EventBus } from '../harness/ports'
import { notImplemented } from '../harness/not-implemented'

/** The two event kinds written to `chat.ndjson` (one SessionEvent JSON per line). */
export type LoggedEvent = Extract<SessionEvent, { type: 'block' | 'patch' }>

/** Path of a session's audit log: `<data>/sessions/<id>/chat.ndjson`. */
export function chatLogPath(dataDir: string, sessionId: string): string {
  return notImplemented(`chatLogPath(${dataDir}, ${sessionId})`)
}

/**
 * Folds log text into the transcript (AC-23): blocks in first-seen order, a repeated block id is
 * ignored, patches merge into their block only when the result still parses as a ChatBlock, patches
 * on unknown ids and corrupt or partial lines are skipped. `lastSeq` is the highest seq read (0 if none).
 */
export function foldChatLog(text: string): { blocks: ChatBlock[]; lastSeq: number } {
  return notImplemented(`foldChatLog(${text.length})`)
}

/** Highest seq in the log, read synchronously (the bus seeds its counter on first use, AC-21). */
export function lastSeqSync(dataDir: string, sessionId: string): number {
  return notImplemented(`lastSeqSync(${dataDir}, ${sessionId})`)
}

/** Appends events in order; one line each. */
export async function appendChatLog(
  dataDir: string,
  sessionId: string,
  events: LoggedEvent[],
): Promise<void> {
  return notImplemented(`appendChatLog(${dataDir}, ${sessionId}, ${events.length})`)
}

/**
 * The kernel ChatLog port (AC-20, AC-23). `add`/`patch` stamp the event through the bus (which pushes
 * it), then append it to `chat.ndjson`; writes of one session are chained so lines keep seq order and
 * the returned promise resolves once the line is on disk. A `transient` patch is pushed, never saved.
 * `read` folds the file (missing file → empty chat).
 */
export function createChatLog(deps: { dataDir: string; bus: EventBus }): ChatLog {
  const todo = (what: string) => (): never => notImplemented(`chatLog.${what}`)
  void deps
  return { add: todo('add'), patch: todo('patch'), read: todo('read') }
}
