import type { ChatBlock } from '@shared/chat-blocks'

export type MessageStatus = 'sent' | 'delivered'

/**
 * AC-1: the status line under the newest user message only. Sent while the harness has accepted it and
 * the agent has not started; Delivered once the agent's turn runs or any block followed it.
 */
export function newestUserStatus(
  blocks: readonly ChatBlock[],
  isRunning: boolean,
): { id: string; status: MessageStatus } | undefined {
  let index = -1
  blocks.forEach((b, i) => {
    if (b.type === 'text' && b.role === 'user') index = i
  })
  const block = blocks[index]
  if (!block) return undefined
  const started = isRunning || index < blocks.length - 1
  return { id: block.id, status: started ? 'delivered' : 'sent' }
}
