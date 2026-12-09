import type { AttachmentRef } from '@shared/attachments'
import type { QueueChange, QueuedMessage, SendMode } from '@shared/blocks-stream'

export type Item = {
  id: string
  /** When the user sent it. */
  at: number
  text: string
  mode: SendMode
  /** Images that go with the message (spec 026). */
  attachments?: AttachmentRef[]
  /** Silent items (answers to blocks) never show in the queue. */
  silent?: boolean
  /**
   * Called when the item is delivered: records it in the chat and returns what the agent reads, or
   * undefined when the app refused it (nothing runs for it).
   */
  prepare: () => Promise<
    { prompt: string; request?: string; attachments?: AttachmentRef[] } | undefined
  >
}

type Deps = {
  run: (
    id: string,
    prompt: string,
    request?: string,
    attachments?: AttachmentRef[],
  ) => Promise<void>
  onChange: (id: string, change: QueueChange) => void
}

const view = (i: Item): QueuedMessage => ({
  id: i.id,
  text: i.text,
  at: i.at,
  mode: i.mode,
  ...(i.attachments?.length ? { attachments: i.attachments } : {}),
})

/**
 * The messages a generation's chat has accepted but not yet given to the agent (spec 024). One pump per
 * generation runs them one turn at a time; everything waiting becomes a single turn, so the agent reads all
 * of it. Every change is reported with the whole queue after it.
 */
export function createInbox({ run, onChange }: Deps) {
  const items = new Map<string, Item[]>()
  const pumping = new Set<string>()
  const list = (id: string): Item[] => items.get(id) ?? []
  const shown = (id: string): QueuedMessage[] =>
    list(id)
      .filter((i) => !i.silent)
      .map(view)
  const change = (id: string, op: QueueChange['op'], i: Item): void => {
    if (!i.silent) onChange(id, { op, item: view(i), at: Date.now(), queue: shown(id) })
  }
  return {
    isPumping: (id: string): boolean => pumping.has(id),
    /** Messages waiting (the ones the user can see). */
    count: (id: string): number => shown(id).length,
    queue: shown,
    push: (id: string, item: Item): void => {
      items.set(id, [...list(id), item])
      change(id, 'queued', item)
    },
    /** The user took a message back. False when it was already delivered. */
    cancel: (id: string, itemId: string): boolean => {
      const item = list(id).find((i) => i.id === itemId)
      if (!item) return false
      items.set(
        id,
        list(id).filter((i) => i !== item),
      )
      change(id, 'cancelled', item)
      return true
    },
    /** Stop: waiting messages are dropped. */
    clear: (id: string): void => {
      for (const item of [...list(id)]) {
        items.set(
          id,
          list(id).filter((i) => i !== item),
        )
        change(id, 'cancelled', item)
      }
    },
    /** Runs waiting messages turn by turn; a no-op when a pump already runs or nothing waits. */
    pump: async (id: string): Promise<void> => {
      if (pumping.has(id)) return
      pumping.add(id)
      try {
        while (list(id).length > 0) {
          const batch = list(id)
          items.delete(id)
          for (const i of batch) change(id, 'dequeued', i)
          const ready: { prompt: string; request?: string; attachments?: AttachmentRef[] }[] = []
          for (const i of batch) {
            const r = await i.prepare()
            if (r) ready.push(r)
          }
          if (ready.length === 0) continue
          const request = ready.findLast((r) => r.request)?.request
          await run(
            id,
            ready.map((r) => r.prompt).join('\n\n'),
            request,
            ready.flatMap((r) => r.attachments ?? []),
          )
        }
      } finally {
        pumping.delete(id)
      }
    },
  }
}
