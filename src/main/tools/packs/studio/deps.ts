import { notImplemented } from '../../../harness/not-implemented'

/** A card in the chat that still waits for the user. */
export type OpenCard = 'questions' | 'plan'

/**
 * What the studio tools need beyond `ToolContext` (spec 052). `openCard` is wired in Phase 2 from W4's
 * `ChatLog.read` (the kernel gives tools no chat reader); ids and clock are injectable for tests.
 */
export type StudioDeps = {
  /** The newest questions or plan card that has no answer or decision yet, if any. */
  openCard: (sessionId: string) => Promise<OpenCard | undefined>
  newId: () => string
  now: () => number
}

export const liveStudioDeps: StudioDeps = {
  openCard: () => notImplemented('studio openCard (wired in Phase 2)'),
  newId: () => notImplemented('studio newId'),
  now: () => notImplemented('studio now'),
}
