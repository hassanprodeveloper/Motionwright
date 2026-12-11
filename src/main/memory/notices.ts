import { randomUUID } from 'node:crypto'
import { mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'
import { Memory } from '@shared/memory'
import type { ChatBlock } from '@shared/chat-blocks'
import type { ChatLog } from '../harness/ports'
import type { MemoryStore } from './store'

/** How a memory changed in one tool call. `previous` is the state Undo restores (none for a new memory). */
export type MemoryChange =
  | { action: 'saved'; memory: Memory }
  | { action: 'updated'; memory: Memory; previous: Memory }
  | { action: 'forgot'; memory: Memory }

const UndoRecord = z.object({
  sessionId: z.string(),
  blockId: z.string(),
  memoryId: z.uuid(),
  /** Written back by Undo; absent means Undo deletes the memory. */
  restore: Memory.optional(),
  text: z.string(),
})
type UndoRecord = z.infer<typeof UndoRecord>

const KEEP_RECORDS = 200
const TOKEN = /^[\w-]{1,64}$/

export type UndoResult = { ok: true; text: string } | { ok: false; reason: string }

export type MemoryNotices = {
  /** Posts the notice (with an Undo token) into the session's chat. */
  announce: (sessionId: string, change: MemoryChange) => Promise<void>
  /** Single use; works after a restart because the record is a file. */
  undo: (token: string) => Promise<UndoResult>
}

export type MemoryNoticeDeps = {
  dataDir: string
  chat: Pick<ChatLog, 'add' | 'patch'>
  store: Pick<MemoryStore, 'restore'>
  now?: () => number
  newId?: () => string
}

const textOf = (c: MemoryChange): string =>
  c.action === 'saved'
    ? `Remembered: ${c.memory.title}`
    : c.action === 'updated'
      ? `Updated memory: ${c.memory.title}`
      : `Forgot: ${c.memory.title}`

const restoreOf = (c: MemoryChange): Memory | undefined =>
  c.action === 'saved' ? undefined : c.action === 'updated' ? c.previous : c.memory

/** Chat notices for memory changes, each with a single-use Undo kept as `<data>/memory-undo/<token>.json`. */
export function createMemoryNotices(deps: MemoryNoticeDeps): MemoryNotices {
  const dir = join(deps.dataDir, 'memory-undo')
  const now = deps.now ?? Date.now
  const newId = deps.newId ?? randomUUID

  const prune = async (): Promise<void> => {
    const names = await readdir(dir).catch(() => [] as string[])
    if (names.length <= KEEP_RECORDS) return
    const dated = await Promise.all(
      names.map(async (n) => ({
        n,
        t: (await stat(join(dir, n)).catch(() => undefined))?.mtimeMs ?? 0,
      })),
    )
    dated.sort((a, b) => a.t - b.t)
    await Promise.all(
      dated.slice(0, names.length - KEEP_RECORDS).map((d) => rm(join(dir, d.n), { force: true })),
    )
  }

  const announce: MemoryNotices['announce'] = async (sessionId, change) => {
    const token = newId()
    const blockId = newId()
    const text = textOf(change)
    const restore = restoreOf(change)
    const record: UndoRecord = {
      sessionId,
      blockId,
      memoryId: change.memory.id,
      ...(restore ? { restore } : {}),
      text,
    }
    await mkdir(dir, { recursive: true })
    await writeFile(join(dir, `${token}.json`), JSON.stringify(record))
    const block: ChatBlock = {
      type: 'notice',
      at: now(),
      id: blockId,
      topic: 'memory',
      text,
      action: { label: 'Undo', kind: 'undo-memory', token },
    }
    await deps.chat.add(sessionId, block)
    await prune()
  }

  const undo: MemoryNotices['undo'] = async (token) => {
    if (!TOKEN.test(token)) return { ok: false, reason: 'This Undo is not valid.' }
    const file = join(dir, `${token}.json`)
    let record: UndoRecord
    try {
      record = UndoRecord.parse(JSON.parse(await readFile(file, 'utf8')))
    } catch {
      return { ok: false, reason: 'This Undo is no longer available.' }
    }
    await rm(file, { force: true })
    await deps.store.restore(record.memoryId, record.restore)
    const text = `Undone: ${record.text}`
    await deps.chat.patch(record.sessionId, record.blockId, { text, done: true })
    return { ok: true, text }
  }

  return { announce, undo }
}
