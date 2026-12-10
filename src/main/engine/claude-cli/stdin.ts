import type { EngineTurnInput } from '../port'
import { notImplemented } from '../../harness/not-implemented'

/** Tag the bearings are wrapped in inside the user message. */
export const BEARINGS_TAG = 'session_bearings'
/** Tag the rebuilt transcript is wrapped in after a lost engine session. */
export const TRANSCRIPT_TAG = 'earlier_conversation'

/**
 * The text part of a turn (spec 047 AC-5): `<session_bearings>` first, then `<earlier_conversation>`
 * only when a transcript is given, then the prompt, separated by blank lines.
 */
export const turnText: (
  turn: Pick<EngineTurnInput, 'prompt' | 'bearings' | 'transcript'>,
) => string = () => notImplemented('claude-cli turnText')

/**
 * The one stream-json line written to the CLI's stdin: images first as base64 `image` blocks, then one
 * `text` block with `turnText`. Ends with a newline.
 */
export const stdinMessage: (
  turn: Pick<EngineTurnInput, 'prompt' | 'bearings' | 'transcript' | 'images'>,
) => string = () => notImplemented('claude-cli stdinMessage')
