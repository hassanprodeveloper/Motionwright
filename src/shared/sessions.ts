import { z } from 'zod'

/** Most chat tabs open at once (ADR 0023). */
export const MAX_TABS = 8
/** Most agent turns running at once across all sessions, unless the setting says otherwise (ADR 0020). */
export const DEFAULT_MAX_CONCURRENT_TURNS = 3
export const SESSION_TITLE_MAX = 80
export const NEW_SESSION_TITLE = 'New chat'

/** One status set for sidebar rows and tabs (Orca model). */
export const SessionStatus = z.enum(['working', 'needs-you', 'done', 'failed', 'idle', 'paused'])
export type SessionStatus = z.infer<typeof SessionStatus>

export const PlanStep = z.object({
  title: z.string().trim().min(1).max(120),
  done: z.boolean().default(false),
})
export type PlanStep = z.infer<typeof PlanStep>

/** Why and when a session continues by itself after a failed turn (spec 054 AC-16). */
export const ResumeAt = z.object({
  kind: z.enum(['offline', 'usage-limit', 'backoff']),
  at: z.iso.datetime().optional(),
  /** Back-off retries used for the original turn (offline and usage-limit waits do not count). */
  attempt: z.number().int().min(0).default(0),
  /** Usage-limit waits used for the original turn; the harness gives up after 24. */
  limitWaits: z.number().int().min(0).optional(),
})
export type ResumeAt = z.infer<typeof ResumeAt>

/**
 * The bearings: what the harness injects into every turn from `session.json`, so the agent keeps its
 * rules after compaction (ADR 0023). Written only by tools and the harness, never parsed from chat.
 */
export const SessionState = z.object({
  brief: z.string().max(4000).default(''),
  brandKitId: z.uuid().optional(),
  plan: z.array(PlanStep).max(20).default([]),
  /** Short facts the agent chose to keep (decisions, user corrections). Newest last. */
  notes: z.array(z.string().trim().min(1).max(300)).max(50).default([]),
  /** Tools this session loaded via `tools_load` (ADR 0021). Core tools are never listed here. */
  loadedTools: z.array(z.string()).default([]),
  /** Jobs the agent waits on; when one ends the session resumes (ADR 0022). */
  waitingOn: z.array(z.uuid()).default([]),
  /** A pending automatic continue after a break (spec 054 AC-16). */
  resumeAt: ResumeAt.optional(),
  /** The user paused this session (spec 054 AC-21); no automatic turn runs while true. */
  paused: z.boolean().optional(),
  /** "Don't use memory in this chat" (spec 055 AC-12). */
  memoryOff: z.boolean().optional(),
})
export type SessionState = z.infer<typeof SessionState>

export const Session = z.object({
  id: z.uuid(),
  title: z.string().trim().min(1).max(SESSION_TITLE_MAX),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  engine: z.string().min(1).default('claude-cli'),
  /** Agent profile (system prompt variant + allowed packs). `main` is the chat agent; sub-agents come later. */
  profile: z
    .string()
    .regex(/^[a-z][a-z0-9-]*$/)
    .default('main'),
  /** Set when another session's agent started this one (future sub-agents); top-level sessions have none. */
  parentSessionId: z.uuid().optional(),
  /** The engine's own session id, used to resume. Cleared when the engine reports it lost. */
  engineSessionId: z.string().optional(),
  status: SessionStatus.default('idle'),
  /** True when the user has not looked at the session since it reached done/failed/needs-you. */
  unread: z.boolean().default(false),
  state: SessionState.default({ brief: '', plan: [], notes: [], loadedTools: [], waitingOn: [] }),
})
export type Session = z.infer<typeof Session>

export const SessionSummary = Session.pick({
  id: true,
  title: true,
  status: true,
  unread: true,
  updatedAt: true,
})
export type SessionSummary = z.infer<typeof SessionSummary>

export const TabsState = z
  .object({
    open: z.array(z.uuid()).max(MAX_TABS),
    active: z.uuid().nullable(),
  })
  .refine((t) => t.active === null || t.open.includes(t.active), {
    message: 'The active tab must be one of the open tabs.',
  })
export type TabsState = z.infer<typeof TabsState>
