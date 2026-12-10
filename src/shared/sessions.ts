import { z } from 'zod'

/** Most chat tabs open at once (spec 046). */
export const MAX_TABS = 8

export const SessionStatus = z.enum(['working', 'needs-you', 'done', 'failed', 'idle'])
export type SessionStatus = z.infer<typeof SessionStatus>

/** Bearings the agent re-reads each turn so it never starts blind. */
export const SessionState = z.object({
  brief: z.string().default(''),
  brandKitId: z.string().optional(),
  loadedTools: z.array(z.string()).default([]),
})
export type SessionState = z.infer<typeof SessionState>

export const Session = z.object({
  id: z.uuid(),
  title: z.string().trim().min(1).max(80),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  engine: z.string().min(1).default('claude-cli'),
  engineSessionId: z.string().optional(),
  status: SessionStatus.default('idle'),
  state: SessionState.default({ brief: '', loadedTools: [] }),
})
export type Session = z.infer<typeof Session>

export const SessionSummary = Session.pick({
  id: true,
  title: true,
  status: true,
  updatedAt: true,
})
export type SessionSummary = z.infer<typeof SessionSummary>

export const TabsState = z.object({
  open: z.array(z.uuid()).max(MAX_TABS),
  active: z.uuid().nullable(),
})
export type TabsState = z.infer<typeof TabsState>
