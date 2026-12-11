import { z } from 'zod'
import type { SearchOutcome } from './ports'
import { sanitizeResults } from './text'

const ToolResult = z.object({
  type: z.literal('tool_result'),
  is_error: z.boolean().optional(),
  content: z.union([
    z.string(),
    z.array(z.object({ type: z.string(), text: z.string().optional() })),
  ]),
})
const UserEvent = z.object({
  type: z.literal('user'),
  message: z.object({ content: z.array(z.unknown()) }),
})
const Link = z.object({ title: z.string(), url: z.string(), snippet: z.string().optional() })

const textOf = (c: z.infer<typeof ToolResult>['content']): string =>
  typeof c === 'string' ? c : c.map((p) => p.text ?? '').join('\n')

const UNAVAILABLE = 'Web search is not available for your Claude plan or region.'
const REFUSED = /permission|not available|not allowed|denied|unsupported|disabled/i

/**
 * Reads the recorded shape of the CLI's stream-json output: the `tool_result` text holds
 * `Links: [{"title","url"},...]` on one line. Links come from there, never from the model's summary.
 */
export function parseSearchStream(lines: readonly string[]): SearchOutcome {
  let sawResult = false
  for (const line of lines) {
    let json: unknown
    try {
      json = JSON.parse(line)
    } catch {
      continue
    }
    const user = UserEvent.safeParse(json)
    if (!user.success) continue
    for (const part of user.data.message.content) {
      const tr = ToolResult.safeParse(part)
      if (!tr.success) continue
      const text = textOf(tr.data.content)
      if (tr.data.is_error)
        return REFUSED.test(text)
          ? { ok: false, error: UNAVAILABLE, unavailable: true }
          : { ok: false, error: 'The web search failed.' }
      sawResult = true
      const links = /^Links: (\[.*\])\s*$/m.exec(text)?.[1]
      if (!links) continue
      try {
        const parsed = z.array(Link).safeParse(JSON.parse(links))
        if (parsed.success) return { ok: true, results: sanitizeResults(parsed.data) }
      } catch {
        // fall through to the failure below
      }
    }
  }
  return {
    ok: false,
    error: sawResult
      ? 'The search came back in a form that could not be read.'
      : 'The search did not return any results.',
  }
}
