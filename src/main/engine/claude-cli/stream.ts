import type { EngineEvent } from '@shared/engine'
import type { UsageWindow } from '@shared/claude'
import { notImplemented } from '../../harness/not-implemented'

/** Engine events the parser emits itself; `done` and `error` are decided by the adapter from `result`. */
export type StreamedEvent = Exclude<EngineEvent, { type: 'done' | 'error' }>

/** The CLI's final line of a turn. */
export type ResultLine = {
  type: 'result'
  isError: boolean
  /** `errors` joined by newlines, else `result`, else empty. */
  message: string
  sessionId?: string
  usage?: { inputTokens?: number; outputTokens?: number; cachedTokens?: number }
}

/** Rate-limit windows the CLI reports (`rate_limit_event`), for Setup & Settings. */
export type LimitsLine = { type: 'limits'; windows: UsageWindow[] }

export type ParsedLine = StreamedEvent | ResultLine | LimitsLine

/**
 * Stateful reader for one turn's stdout lines (spec 047 AC-6), `--include-partial-messages` shapes
 * (CLI 2.1.339, sample in `fixtures/partial-text.ndjson`):
 * - `content_block_delta` text/thinking → `delta` keyed `<api_message_id>:<index>`; `content_block_stop` →
 *   `block-end` for text/thinking blocks.
 * - `tool_use` start → `tool-start`; its `input_json_delta`s are joined and emitted once as `tool-input` at
 *   the block stop (nothing when the JSON is cut off).
 * - `user` message `tool_result` → `tool-result` (ok = !is_error, text from string or text parts).
 * - `system/api_retry` → `retry`; `rate_limit_event` → `limits` (five_hour, seven_day); `result` → result.
 * - Events with a `parent_tool_use_id` (subagents) are ignored.
 * - A complete `assistant` message whose id already streamed is dropped; one that never streamed becomes
 *   a `delta` + `block-end` pair so the harness sees one shape.
 * - A line that is not JSON gives nothing.
 */
export const createStreamParser: () => (line: string) => ParsedLine[] = () =>
  notImplemented('claude-cli createStreamParser')
