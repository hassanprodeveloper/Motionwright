import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { MAX_VERIFY_PASSES, VerifyBudget } from '@shared/verify'

/**
 * Verify budget (spec 051, PRD R6): at most MAX_VERIFY_PASSES automatic passes per output, then the agent
 * shows the user. Counted in `<sessionDir>/verify/budget.json` (VerifyBudget) because it is per output,
 * survives restarts and must not grow the kernel SessionState. Reset when the user sends a message
 * (cross-workstream request to W1: the turn runner calls `resetVerifyBudgets` before a user turn).
 */
export const budgetFile = (sessionDir: string): string => join(sessionDir, 'verify', 'budget.json')

export type PassTaken = { ok: true; pass: number; passesLeft: number } | { ok: false; used: number }

async function load(sessionDir: string): Promise<VerifyBudget> {
  try {
    const parsed = VerifyBudget.safeParse(
      JSON.parse(await readFile(budgetFile(sessionDir), 'utf8')),
    )
    return parsed.success ? parsed.data : {}
  } catch {
    return {}
  }
}

/** One pass at a time per session folder, so parallel verify calls never lose a count. */
const locks = new Map<string, Promise<unknown>>()
function serial<T>(key: string, work: () => Promise<T>): Promise<T> {
  const next = (locks.get(key) ?? Promise.resolve()).then(work, work)
  locks.set(
    key,
    next.catch(() => undefined),
  )
  return next
}

/** Counts one pass for the output, or refuses when the budget is used up (nothing is counted then). */
export function takeVerifyPass(sessionDir: string, outputId: string): Promise<PassTaken> {
  return serial(sessionDir, async () => {
    const budget = await load(sessionDir)
    const used = budget[outputId] ?? 0
    if (used >= MAX_VERIFY_PASSES) return { ok: false, used }
    const pass = used + 1
    const file = budgetFile(sessionDir)
    await mkdir(dirname(file), { recursive: true })
    await writeFile(file, JSON.stringify({ ...budget, [outputId]: pass }, null, 2))
    return { ok: true, pass, passesLeft: MAX_VERIFY_PASSES - pass }
  })
}

/** Clears every output's count for the session. A missing file is fine. */
export function resetVerifyBudgets(sessionDir: string): Promise<void> {
  return serial(sessionDir, () => rm(budgetFile(sessionDir), { force: true }))
}
