import { mkdir, rename } from 'node:fs/promises'
import { basename, join } from 'node:path'
import type { ChatBlock } from '@shared/chat-blocks'
import type { ChatLog } from '../harness/ports'
import type { fakeBus } from './fakes'
import type { SessionTrash } from './types'

/** Test-only chat fakes and fixtures for spec 050 (re-exported by `fakes.ts`). */
/** In-memory ChatLog over a fake bus: `seed` sets blocks, add/patch go through the bus (patches merged shallowly). */
export function fakeChatLog(
  bus: ReturnType<typeof fakeBus>,
): ChatLog & { seed: (sid: string, list: ChatBlock[]) => void } {
  const chats = new Map<string, ChatBlock[]>()
  const seqs = new Map<string, number>()
  const bump = (sid: string): void => void seqs.set(sid, (seqs.get(sid) ?? 0) + 1)
  return {
    seed: (sid, list) => (chats.set(sid, [...list]), seqs.set(sid, list.length), undefined),
    add: async (sessionId, block) => {
      bump(sessionId)
      chats.set(sessionId, [...(chats.get(sessionId) ?? []), block])
      return bus.session({ sessionId, type: 'block', block })
    },
    patch: async (sessionId, id, patch, opts) => {
      bump(sessionId)
      const list = chats.get(sessionId) ?? []
      chats.set(
        sessionId,
        list.map((b) => (b.id === id ? ({ ...b, ...patch } as ChatBlock) : b)),
      )
      return bus.session({
        sessionId,
        type: 'patch',
        id,
        patch,
        ...(opts?.transient ? { transient: true } : {}),
      })
    },
    read: async (sessionId) => ({
      blocks: chats.get(sessionId) ?? [],
      lastSeq: seqs.get(sessionId) ?? 0,
    }),
  }
}

/** Records `put` calls; with `trashDir` it really moves the path there, like W7's trash. */
export function fakeTrash(
  ops: string[] = [],
  trashDir?: string,
): SessionTrash & {
  items: { path: string; kind: string; title: string }[]
} {
  const items: { path: string; kind: string; title: string }[] = []
  return {
    items,
    put: async (path, meta) => {
      ops.push('trash.put')
      items.push({ path, ...meta })
      if (trashDir) {
        await mkdir(trashDir, { recursive: true })
        await rename(path, join(trashDir, basename(path)))
      }
      return crypto.randomUUID()
    },
  }
}

export const blocks = {
  userText: (id: string, text: string): ChatBlock => ({ type: 'text', id, role: 'user', text }),
  agentText: (id: string, text: string): ChatBlock => ({
    type: 'text',
    id,
    role: 'agent',
    text,
    streaming: true,
  }),
  questions: (id: string): ChatBlock => ({
    type: 'questions',
    id,
    questions: [
      {
        id: 'q1',
        header: 'Style',
        question: 'Which style?',
        allowOther: true,
        options: [
          { id: 'bold', label: 'Bold' },
          { id: 'calm', label: 'Calm' },
        ],
      },
    ],
  }),
  plan: (id: string): ChatBlock => ({
    type: 'plan',
    id,
    title: 'Plan',
    summary: 'Make it',
    steps: [{ title: 'Draft' }],
  }),
  output: (id: string): ChatBlock => ({
    type: 'output',
    id,
    outputId: crypto.randomUUID(),
    versionId: 'v1',
    kind: 'image',
    title: 'Thumbnail',
  }),
  error: (id: string, canRetry: boolean): ChatBlock => ({
    type: 'error',
    id,
    message: 'Engine stopped',
    canRetry,
  }),
}

/** Resolver fake: only `known` ids exist. */
export const fakeElements = (known: ReadonlySet<string>) => ({
  get: async (ref: { id: string }) =>
    known.has(ref.id)
      ? {
          id: ref.id,
          kind: 'image' as const,
          name: 'x',
          file: 'f.png',
          source: 'upload' as const,
          tags: [],
          createdAt: new Date(0).toISOString(),
        }
      : undefined,
})
