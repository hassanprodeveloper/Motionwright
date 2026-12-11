import type { ChatBlock } from '@shared/chat-blocks'
import { blockLines } from './transcript-lines'

/** Largest transcript in characters (about 16k tokens). */
export const TRANSCRIPT_MAX = 64_000
/** First line of a transcript whose oldest turns were dropped. */
export const TRANSCRIPT_OMITTED = '…(earlier turns omitted)'

/** Splits the chat into turns: each starts at a user `text` block (blocks before the first form one too). */
const turnsOf = (blocks: readonly ChatBlock[]): string[] => {
  const turns: string[][] = []
  for (const b of blocks) {
    if ((b.type === 'text' && b.role === 'user') || turns.length === 0) turns.push([])
    turns.at(-1)?.push(...blockLines(b))
  }
  return turns.filter((t) => t.length > 0).map((t) => t.join('\n'))
}

/**
 * The session's chat as text, for an engine that cannot continue its own session: a lost session
 * (spec 047 AC-22), an engine without `capabilities.resume` (AC-40), and a future engine switch. One line
 * per saved block, oldest first:
 * - `text` → `User: …` / `Agent: …` (user attachments as `[attached N image(s)]`);
 * - `tool-call` → `Tool <name>: <detail> → <state>: <result>` (one line);
 * - `questions` → `Agent asked: <question> …`, with `User answered: …` when answered;
 * - `plan` → `Agent proposed plan "<title>": <steps>` and `User <approved|asked for changes>` when decided;
 * - `note` → `Note: …`; `job`/`output` → one line each; `error` → `Error: …`.
 * `thinking` and `turn` blocks and streaming state are left out. Turns (from a user `text` block to the next
 * one) are kept whole, newest first, while they fit `limit`; when older turns are dropped the text starts
 * with TRANSCRIPT_OMITTED. A single newest turn larger than `limit` keeps its last `limit` characters.
 */
export const transcriptOf = (blocks: readonly ChatBlock[], limit = TRANSCRIPT_MAX): string => {
  const turns = turnsOf(blocks)
  const whole = turns.join('\n')
  if (whole.length <= limit) return whole
  const kept: string[] = []
  let size = TRANSCRIPT_OMITTED.length
  for (const turn of [...turns].reverse()) {
    if (size + 1 + turn.length > limit) break
    kept.unshift(turn)
    size += 1 + turn.length
  }
  if (kept.length === 0) return (turns.at(-1) ?? '').slice(-limit)
  return [TRANSCRIPT_OMITTED, ...kept].join('\n')
}
