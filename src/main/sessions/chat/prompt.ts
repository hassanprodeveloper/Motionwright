import type { ChatBlock, UserMessage } from '@shared/chat-blocks'
import { notImplemented } from '../../harness/not-implemented'

/**
 * The prompt text the agent receives for a non-text message (AC-25..AC-27), for example
 * "Answers to “Style”: Bold; Something else: neon" or "Plan approved." / "Changes requested: <note>".
 * Each prompt names the block it answers so the agent can match it.
 */
export function promptFor(
  message: Exclude<UserMessage, { kind: 'text' }>,
  block: ChatBlock,
): string {
  return notImplemented(`promptFor(${message.kind}, ${block.id})`)
}
