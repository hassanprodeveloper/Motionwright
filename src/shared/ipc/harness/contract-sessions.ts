import { z } from 'zod'
import { MAX_MENTIONS_PER_MESSAGE, Mention } from '../../elements'
import { MAX_TABS, SESSION_TITLE_MAX, Session, SessionSummary, TabsState } from '../../sessions'

const id = z.uuid()

/**
 * Result of opening a tab (spec 050). `tab-limit`: MAX_TABS are open, nothing changed; the UI asks
 * which tab to close and calls `sessions:openTab` again with `closeId`.
 */
export const TabsResult = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('ok'), tabs: TabsState }),
  z.object({ kind: z.literal('tab-limit'), tabs: TabsState, requested: id }),
])
export type TabsResult = z.infer<typeof TabsResult>

/**
 * The first message of a session started from Home: text and mentions only. Attachments belong to a
 * session folder that does not exist yet, so Home creates the session first and then sends images
 * with `chat:send` (spec 050 AC-4).
 */
export const FirstMessage = z
  .strictObject({
    kind: z.literal('text'),
    text: z.string().trim(),
    mentions: z.array(Mention).max(MAX_MENTIONS_PER_MESSAGE).optional(),
  })
  .refine((m) => m.text.length > 0 || (m.mentions?.length ?? 0) > 0, {
    message: 'Write a message or mention an element.',
  })
export type FirstMessage = z.infer<typeof FirstMessage>

/** Sessions, the sidebar and the tab strip (spec 050, PRD R1, ADR 0023). */
export const sessionsContract = {
  /** Every session, newest activity (`updatedAt`) first. */
  'sessions:list': { input: z.void(), output: z.array(SessionSummary) },
  /**
   * Creates a session and opens it as the active tab. With a first message the title comes from it and
   * it goes through the same checks as `chat:send`; a refused message leaves no session behind.
   */
  'sessions:create': {
    input: z.object({ message: FirstMessage.optional() }),
    output: z.object({ session: SessionSummary, tabs: TabsResult }),
  },
  'sessions:get': { input: z.object({ id }), output: Session.nullable() },
  'sessions:rename': {
    input: z.object({ id, title: z.string().trim().min(1).max(SESSION_TITLE_MAX) }),
    output: SessionSummary,
  },
  /** Stops a running turn and the session's unfinished jobs, closes its tab, moves it to the trash. */
  'sessions:delete': { input: z.object({ id }), output: z.void() },
  /** The user looked at the session: clears `unread`. */
  'sessions:markRead': { input: z.object({ id }), output: z.void() },
  'sessions:tabs': { input: z.void(), output: TabsState },
  /** Opens (or just activates) a tab. With `closeId`, closes that tab first in the same write. */
  'sessions:openTab': { input: z.object({ id, closeId: id.optional() }), output: TabsResult },
  /** Closes a tab; when it was active, the right neighbour (else the left one) becomes active. */
  'sessions:closeTab': { input: z.object({ id }), output: TabsState },
  /** `open` must be a permutation of the open tabs. */
  'sessions:reorderTabs': {
    input: z.object({ open: z.array(id).max(MAX_TABS) }),
    output: TabsState,
  },
  /** Makes an open tab active and marks its session read. */
  'sessions:activateTab': { input: z.object({ id }), output: TabsState },
} as const
