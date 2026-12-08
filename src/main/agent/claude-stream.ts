import { z } from 'zod'

export type StreamEvent =
  | { kind: 'text'; text: string }
  | { kind: 'result'; isError: boolean; message: string; sessionId?: string }

const Assistant = z.object({
  type: z.literal('assistant'),
  message: z.object({
    content: z.array(z.object({ type: z.string(), text: z.string().optional() })),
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
