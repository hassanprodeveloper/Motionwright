import type { EngineEvent } from '@shared/engine'
import type { UsageWindow } from '@shared/claude'
import {
  RateLimitLine,
  ResultJson,
  RetryLine,
  ToolResultBlock,
  UserLine,
  limitWindows,
  textOf,
} from './stream-lines'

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

export const parseJson = (line: string): unknown => {
  try {
    return JSON.parse(line)
  } catch {
    return undefined
  }
}

const resultOf = (r: ResultJson): ResultLine => {
  const u = r.usage
  return {
    type: 'result',
    isError: r.is_error ?? false,
    message: r.errors?.join('\n') || r.result || '',
    sessionId: r.session_id,
    usage: u && {
      inputTokens: u.input_tokens,
      outputTokens: u.output_tokens,
      cachedTokens: u.cache_read_input_tokens,
    },
  }
}

const toolResults = (content: unknown): StreamedEvent[] =>
  Array.isArray(content)
    ? content.flatMap((c: unknown): StreamedEvent[] => {
        const r = ToolResultBlock.safeParse(c)
        if (!r.success) return []
        const { tool_use_id: id, is_error, content: body } = r.data
        return [{ type: 'tool-result', id, ok: !is_error, text: textOf(body) }]
      })
    : []

/**
 * Lines that need no parser state: retries, tool results (main agent only), rate-limit windows and the
 * final result. `undefined` when the line is none of these.
 */
export const parsePlainLine = (json: unknown): ParsedLine[] | undefined => {
  const retry = RetryLine.safeParse(json)
  if (retry.success)
    return [{ type: 'retry', attempt: retry.data.attempt, max: retry.data.max_retries }]
  const u = UserLine.safeParse(json)
  if (u.success) return u.data.parent_tool_use_id ? [] : toolResults(u.data.message.content)
  const limit = RateLimitLine.safeParse(json)
  if (limit.success) {
    const windows = limitWindows(limit.data.rate_limit_info.unifiedWindows ?? {})
    return windows.length > 0 ? [{ type: 'limits', windows }] : []
  }
  const r = ResultJson.safeParse(json)
  return r.success ? [resultOf(r.data)] : undefined
}
