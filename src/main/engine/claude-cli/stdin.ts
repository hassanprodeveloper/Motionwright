import { escapeTags } from '../../security/escape-tags'
import type { EngineTurnInput } from '../port'

/** Tag the bearings are wrapped in inside the user message. */
export const BEARINGS_TAG = 'session_bearings'
/** Tag the rebuilt transcript is wrapped in after a lost engine session. */
export const TRANSCRIPT_TAG = 'earlier_conversation'

const wrap = (tag: string, body: string): string => `<${tag}>\n${body}\n</${tag}>`

/**
 * The text part of a turn (spec 047 AC-5): `<session_bearings>` first, then `<earlier_conversation>`
 * only when a transcript is given, then the prompt, separated by blank lines.
 */
export const turnText = (
  turn: Pick<EngineTurnInput, 'prompt' | 'bearings' | 'transcript'>,
): string => {
  const parts = [wrap(BEARINGS_TAG, turn.bearings)]
  if (turn.transcript) parts.push(wrap(TRANSCRIPT_TAG, escapeTags(turn.transcript)))
  parts.push(turn.prompt)
  return parts.join('\n\n')
}

/**
 * The one stream-json line written to the CLI's stdin: images first as base64 `image` blocks, then one
 * `text` block with `turnText`. Ends with a newline. Image blocks verified on Claude Code 2.1.339 (spec 026).
 */
export const stdinMessage = (
  turn: Pick<EngineTurnInput, 'prompt' | 'bearings' | 'transcript' | 'images'>,
): string => {
  const images = (turn.images ?? []).map((i) => ({
    type: 'image',
    source: { type: 'base64', media_type: i.mime, data: i.base64 },
  }))
  return `${JSON.stringify({
    type: 'user',
    message: { role: 'user', content: [...images, { type: 'text', text: turnText(turn) }] },
  })}\n`
}
