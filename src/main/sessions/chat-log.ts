import { readFileSync } from 'node:fs'
import { appendFile, mkdir, readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { ChatBlock } from '@shared/chat-blocks'
import { SessionEvent } from '@shared/session-events'
import type { ChatLog, EventBus } from '../harness/ports'

/** The two event kinds written to `chat.ndjson` (one SessionEvent JSON per line). */
export type LoggedEvent = Extract<SessionEvent, { type: 'block' | 'patch' }>

/** Path of a session's audit log: `<data>/sessions/<id>/chat.ndjson`. */
export function chatLogPath(dataDir: string, sessionId: string): string {
  return join(dataDir, 'sessions', sessionId, 'chat.ndjson')
}

/** Parses one line; undefined for corrupt, partial or non-logged events. Keeps the raw objects. */
function parseLine(text: string): (LoggedEvent & Record<string, unknown>) | undefined {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return undefined
  }
  const ok = SessionEvent.safeParse(raw)
  if (!ok.success || (ok.data.type !== 'block' && ok.data.type !== 'patch')) return undefined
  return raw as LoggedEvent & Record<string, unknown>
}

/**
 * Folds log text into the transcript (AC-23): blocks in first-seen order, a repeated block id is
 * ignored, patches merge into their block only when the result still parses as a ChatBlock, patches
 * on unknown ids and corrupt or partial lines are skipped. `lastSeq` is the highest seq read (0 if none).
 */
export function foldChatLog(text: string): { blocks: ChatBlock[]; lastSeq: number } {
  const byId = new Map<string, ChatBlock>()
  let lastSeq = 0
  for (const l of text.split('\n')) {
    if (!l.trim()) continue
    const ev = parseLine(l)
    if (!ev) continue
    lastSeq = Math.max(lastSeq, ev.seq)
    if (ev.type === 'block') {
      const raw = (ev as { block: ChatBlock }).block
      if (!byId.has(raw.id)) byId.set(raw.id, raw)
      continue
    }
    if (ev.transient) continue
    const current = byId.get(ev.id)
    if (!current) continue
    const merged = { ...current, ...ev.patch }
    if (ChatBlock.safeParse(merged).success) byId.set(ev.id, merged as ChatBlock)
  }
  return { blocks: [...byId.values()], lastSeq }
}

/** Highest seq in the log, read synchronously (the bus seeds its counter on first use, AC-21). */
export function lastSeqSync(dataDir: string, sessionId: string): number {
  try {
    return foldChatLog(readFileSync(chatLogPath(dataDir, sessionId), 'utf8')).lastSeq
  } catch {
    return 0
  }
}

/** Appends events in order; one line each. */
export async function appendChatLog(
  dataDir: string,
  sessionId: string,
  events: LoggedEvent[],
): Promise<void> {
  if (events.length === 0) return
  const path = chatLogPath(dataDir, sessionId)
  await mkdir(dirname(path), { recursive: true })
  await appendFile(path, events.map((e) => `${JSON.stringify(e)}\n`).join(''), 'utf8')
}

/**
 * The kernel ChatLog port (AC-20, AC-23). `add`/`patch` stamp the event through the bus (which pushes
 * it), then append it to `chat.ndjson`; writes of one session are chained so lines keep seq order and
 * the returned promise resolves once the line is on disk. A `transient` patch is pushed, never saved.
 * `read` folds the file (missing file → empty chat).
 */
export function createChatLog(deps: { dataDir: string; bus: EventBus }): ChatLog {
  const chains = new Map<string, Promise<void>>()
  const save = (sessionId: string, event: LoggedEvent): Promise<void> => {
    const prev = chains.get(sessionId) ?? Promise.resolve()
    const next = prev
      .catch(() => undefined)
      .then(() => appendChatLog(deps.dataDir, sessionId, [event]))
    chains.set(sessionId, next)
    return next
  }
  return {
    add: async (sessionId, block) => {
      const event = deps.bus.session({ sessionId, type: 'block', block })
      await save(sessionId, event as LoggedEvent)
      return event
    },
    patch: async (sessionId, id, patch, opts) => {
      const transient = opts?.transient === true
      const event = deps.bus.session({
        sessionId,
        type: 'patch',
        id,
        patch,
        ...(transient ? { transient: true } : {}),
      })
      if (!transient) await save(sessionId, event as LoggedEvent)
      return event
    },
    read: async (sessionId) => {
      try {
        return foldChatLog(await readFile(chatLogPath(deps.dataDir, sessionId), 'utf8'))
      } catch {
        return { blocks: [], lastSeq: 0 }
      }
    },
  }
}
