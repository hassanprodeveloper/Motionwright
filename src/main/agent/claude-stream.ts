import { z } from 'zod'
import type { UsageWindow } from '@shared/claude'

export type StreamEvent =
  | { kind: 'text'; text: string }
  | { kind: 'limits'; windows: UsageWindow[] }
  | { kind: 'result'; isError: boolean; message: string; sessionId?: string }

const Assistant = z.object({
  type: z.literal('assistant'),
  message: z.object({
    content: z.array(z.object({ type: z.string(), text: z.string().optional() })),
  }),
})
const Window = z.object({ utilization: z.number(), resetsAt: z.number() })
const RateLimit = z.object({
  type: z.literal('rate_limit_event'),
  rate_limit_info: z.object({
    unifiedWindows: z.record(z.string(), Window.or(z.unknown())).optional(),
  }),
})
const Result = z.object({
  type: z.literal('result'),
  is_error: z.boolean().optional(),
  result: z.string().optional(),
  errors: z.array(z.string()).optional(),
  session_id: z.string().optional(),
})

/** Reads one line of the CLI's stream-json output. Only text and the final result matter to the app. */
export function parseStreamLine(line: string): StreamEvent | undefined {
  let json: unknown
  try {
    json = JSON.parse(line)
  } catch {
    return undefined
  }
  const a = Assistant.safeParse(json)
  if (a.success) {
    const text = a.data.message.content
      .flatMap((c) => (c.type === 'text' && c.text ? [c.text] : []))
      .join('')
    return text.trim() ? { kind: 'text', text } : undefined
  }
  const limit = RateLimit.safeParse(json)
  if (limit.success) {
    const found = limit.data.rate_limit_info.unifiedWindows ?? {}
    const windows = (['five_hour', 'seven_day'] as const).flatMap((id) => {
      const w = Window.safeParse(found[id])
      return w.success ? [{ id, ...w.data }] : []
    })
    return windows.length > 0 ? { kind: 'limits', windows } : undefined
  }
  const r = Result.safeParse(json)
  if (r.success)
    return {
      kind: 'result',
      isError: r.data.is_error ?? false,
      message: r.data.errors?.join('\n') || r.data.result || '',
      sessionId: r.data.session_id,
    }
  return undefined
}
