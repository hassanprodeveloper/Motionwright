import type { ElementResolver, JobQueue, Trash } from '../harness/ports'

/** What the session service needs from the job queue (W3, spec 049). */
export type JobControl = Pick<JobQueue, 'list' | 'cancel'>

/** Mentions are checked with the kernel resolver (W7): `get` returning undefined means the element is gone. */
export type MentionCheck = Pick<ElementResolver, 'get'>

/**
 * Throws a plain-words error when an attached image of the session is gone. Production: W7's
 * `AttachmentService.resolve(sessionId, ids)` (spec 053).
 */
export type ImageCheck = (sessionId: string, ids: string[]) => Promise<unknown>

/** Session delete moves the folder to W7's trash (lead decision, kernel v2). */
export type SessionTrash = Pick<Trash, 'put'>

/** User-facing refusals of the sessions and chat services. */
export const SessionErrors = {
  missing: 'This session does not exist.',
  firstMessageKind: 'Start a chat with a written message.',
  tabNotOpen: 'Open the tab first.',
  badOrder: 'The new tab order must list exactly the open tabs.',
  badMention: 'A mentioned element no longer exists. Pick it again.',
  duplicateMention: 'Each element can be mentioned once per message.',
  questionsGone: 'These questions were already answered or replaced.',
  unknownQuestion: 'An answer refers to a question that was not asked.',
  planGone: 'This plan was already decided or does not exist.',
  outputGone: 'This output was already decided or was removed.',
  nothingToRetry: 'There is nothing to retry.',
} as const
