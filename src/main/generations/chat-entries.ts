import { z } from 'zod'
import { MessageBlock } from '@shared/blocks'

export const ChatEntry = z.discriminatedUnion('op', [
  z.object({ op: z.literal('add'), block: MessageBlock }),
  z.object({ op: z.literal('patch'), id: z.string(), patch: z.record(z.string(), z.unknown()) }),
])
export type ChatEntry = z.infer<typeof ChatEntry>

/** Rebuilds the chat from `chat.ndjson` text: an `add` appends a block, a `patch` changes one. */
export function foldChat(text: string): MessageBlock[] {
  const blocks: MessageBlock[] = []
  for (const line of text.split('\n').filter(Boolean)) {
    const entry = ChatEntry.parse(JSON.parse(line))
    if (entry.op === 'add') blocks.push(entry.block)
    else {
      const i = blocks.findIndex((b) => b.id === entry.id)
      const current = blocks[i]
      if (current) blocks[i] = MessageBlock.parse({ ...current, ...entry.patch })
    }
  }
  return blocks
}
