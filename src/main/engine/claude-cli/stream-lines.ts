import { z } from 'zod'
import type { UsageWindow } from '@shared/claude'

/** Line shapes of `claude -p --output-format stream-json --include-partial-messages` (CLI 2.1.339). */
export const Delta = z.union([
  z.object({ type: z.literal('text_delta'), text: z.string() }),
  z.object({ type: z.literal('thinking_delta'), thinking: z.string() }),
  z.object({ type: z.literal('input_json_delta'), partial_json: z.string() }),
])
export const StreamWrapper = z.object({
  type: z.literal('stream_event'),
  event: z.object({
    type: z.string(),
    index: z.number().optional(),
    content_block: z
      .object({ type: z.string(), id: z.string().optional(), name: z.string().optional() })
      .optional(),
    delta: z.unknown().optional(),
  }),
  api_message_id: z.string().optional(),
  parent_tool_use_id: z.string().nullish(),
})
export type StreamWrapper = z.infer<typeof StreamWrapper>

export const RetryLine = z.object({
  type: z.literal('system'),
  subtype: z.literal('api_retry'),
  attempt: z.number(),
  max_retries: z.number(),
})
export const ToolResultBlock = z.object({
  type: z.literal('tool_result'),
  tool_use_id: z.string(),
  is_error: z.boolean().optional(),
  content: z.unknown().optional(),
})
export const UserLine = z.object({
  type: z.literal('user'),
  parent_tool_use_id: z.string().nullish(),
  message: z.object({ content: z.unknown() }),
})
export const AssistantLine = z.object({
  type: z.literal('assistant'),
  parent_tool_use_id: z.string().nullish(),
  message: z.object({
    id: z.string().optional(),
    content: z.array(
      z.object({ type: z.string(), text: z.string().optional(), thinking: z.string().optional() }),
    ),
  }),
})
export type AssistantLine = z.infer<typeof AssistantLine>
const Window = z.object({ utilization: z.number(), resetsAt: z.number() })
export const RateLimitLine = z.object({
  type: z.literal('rate_limit_event'),
  rate_limit_info: z.object({ unifiedWindows: z.record(z.string(), z.unknown()).optional() }),
})
export const ResultJson = z.object({
  type: z.literal('result'),
  is_error: z.boolean().optional(),
  result: z.string().optional(),
  errors: z.array(z.string()).optional(),
  session_id: z.string().optional(),
  usage: z
    .object({
      input_tokens: z.number().optional(),
      output_tokens: z.number().optional(),
      cache_read_input_tokens: z.number().optional(),
    })
    .optional(),
})
export type ResultJson = z.infer<typeof ResultJson>

/** The five-hour and seven-day windows of a rate-limit event. */
export const limitWindows = (found: Record<string, unknown>): UsageWindow[] =>
  (['five_hour', 'seven_day'] as const).flatMap((id) => {
    const w = Window.safeParse(found[id])
    return w.success ? [{ id, ...w.data }] : []
  })

/** Text of a tool result: a plain string, or the text parts joined. */
export const textOf = (content: unknown): string =>
  typeof content === 'string'
    ? content
    : Array.isArray(content)
      ? content
          .flatMap((c: unknown) => {
            const t = z.object({ text: z.string() }).safeParse(c)
            return t.success ? [t.data.text] : []
          })
          .join(' ')
      : ''
