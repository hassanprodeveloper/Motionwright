import type { ChatBlock } from '@shared/chat-blocks'
import { notImplemented } from '../not-implemented'

export const TRANSCRIPT_MAX = 4000

/**
 * Recent chat text for rebuilding a lost engine session (spec 047 AC-22): `User: …` / `Agent: …` lines of
 * text blocks only, newest kept, at most `limit` characters, oldest first.
 */
export const transcriptOf: (blocks: readonly ChatBlock[], limit?: number) => string = () =>
  notImplemented('transcriptOf')
