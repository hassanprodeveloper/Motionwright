import type { ChatBlock } from '@shared/chat-blocks'
import { notImplemented } from '../not-implemented'

/** Largest transcript in characters (about 16k tokens). */
export const TRANSCRIPT_MAX = 64_000
/** First line of a transcript whose oldest turns were dropped. */
export const TRANSCRIPT_OMITTED = '…(earlier turns omitted)'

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
export const transcriptOf: (blocks: readonly ChatBlock[], limit?: number) => string = () =>
  notImplemented('transcriptOf')
