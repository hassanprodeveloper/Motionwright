import { join } from 'node:path'
import { notImplemented } from '../harness/not-implemented'

/**
 * Verify budget (spec 051, PRD R6): at most MAX_VERIFY_PASSES automatic passes per output, then the agent
 * shows the user. Counted in `<sessionDir>/verify/budget.json` (VerifyBudget) because it is per output,
 * survives restarts and must not grow the kernel SessionState. Reset when the user sends a message
 * (cross-workstream request to W1: the turn runner calls `resetVerifyBudgets` before a user turn).
 */
export const budgetFile = (sessionDir: string): string => join(sessionDir, 'verify', 'budget.json')

export type PassTaken = { ok: true; pass: number; passesLeft: number } | { ok: false; used: number }

/** Counts one pass for the output, or refuses when the budget is used up (nothing is counted then). */
export async function takeVerifyPass(sessionDir: string, outputId: string): Promise<PassTaken> {
  void sessionDir
  void outputId
  return notImplemented('takeVerifyPass')
}

/** Clears every output's count for the session. A missing file is fine. */
export async function resetVerifyBudgets(sessionDir: string): Promise<void> {
  void sessionDir
  return notImplemented('resetVerifyBudgets')
}
