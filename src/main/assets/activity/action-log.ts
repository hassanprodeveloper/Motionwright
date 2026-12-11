import { appendFile, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'
import type { ActivityRun } from '@shared/assets/activity'

const Entry = z.object({
  at: z.number().int().nonnegative(),
  actor: z.enum(['agent', 'user']),
  sessionId: z.uuid(),
  tool: z.string(),
  action: z.string(),
  summary: z.string(),
  ok: z.boolean(),
  error: z.string().optional(),
})
export type ActionEntry = z.infer<typeof Entry>

const KEEP = 500

/** App actions by the agent or the user's click (spec 056 AC-14): one JSON line each, in `app-actions.ndjson`. */
export function createActionLog(dataDir: string) {
  const file = join(dataDir, 'app-actions.ndjson')
  return {
    add: async (entry: ActionEntry): Promise<void> => {
      await appendFile(file, `${JSON.stringify(Entry.parse(entry))}\n`)
    },
    /** Newest first, at most KEEP; broken lines are skipped. */
    list: async (sessionId?: string): Promise<ActionEntry[]> => {
      const text = await readFile(file, 'utf8').catch(() => '')
      const rows = text.split('\n').flatMap((line) => {
        try {
          const parsed = Entry.safeParse(JSON.parse(line))
          return parsed.success ? [parsed.data] : []
        } catch {
          return []
        }
      })
      return rows
        .filter((r) => !sessionId || r.sessionId === sessionId)
        .slice(-KEEP)
        .reverse()
    },
  }
}
export type ActionLog = ReturnType<typeof createActionLog>

/** One finished run per action; `actor` says who did it. */
export const actionRun = (entry: ActionEntry, sessionTitle: string | undefined): ActivityRun => ({
  id: `action:${entry.sessionId}:${String(entry.at)}:${entry.action}`,
  sessionId: entry.sessionId,
  sessionTitle: sessionTitle ?? 'Untitled chat',
  kind: 'action',
  actor: entry.actor,
  status: entry.ok ? 'done' : 'failed',
  label: entry.summary,
  startedAt: entry.at,
  endedAt: entry.at,
  ...(entry.error ? { error: entry.error } : {}),
  steps: [],
})
