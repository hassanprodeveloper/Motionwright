import type { ChatBlock } from '@shared/chat-blocks'

/** Tools whose results come from outside the app: web pages, brand sites, files the agent opened. */
const OUTSIDE = /^(research_|brand_create$|Read$|Glob$|Grep$|WebFetch$|WebSearch$|NotebookRead$)/

/**
 * True when the current turn (the blocks after the last `turn` block) already called a research or
 * file-reading tool, so a confirm card shows "Asked during a turn that read outside content" (AC-13).
 */
export function readOutsideContent(blocks: readonly ChatBlock[]): boolean {
  const lastTurn = blocks.findLastIndex((b) => b.type === 'turn')
  return blocks.slice(lastTurn + 1).some((b) => b.type === 'tool-call' && OUTSIDE.test(b.name))
}
