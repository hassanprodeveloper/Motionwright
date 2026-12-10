import type { ToolOutcome } from '@shared/tools/manifest'
import type { VerifyFinding, VerifyReport } from '@shared/verify'
import { notImplemented } from '../harness/not-implemented'

/** Errors first, then warnings; stable within a severity; duplicates (code + where + message) removed. */
export const sortFindings: (findings: readonly VerifyFinding[]) => VerifyFinding[] = () =>
  notImplemented('sortFindings')

/**
 * The agent-facing outcome of a verify pass: status ok, a summary that starts with "Pass N of 3", counts
 * errors and warnings, lists at most MAX_LISTED_FINDINGS findings as "- [code] message → fix", says how many
 * more there are, and ends with what to do next (fix and re-render; or, with 0 passes left, show the user).
 * `preview` is the contact sheet. Summary ≤ RESULT_SUMMARY_MAX.
 */
export const reportOutcome: (report: VerifyReport) => ToolOutcome = () =>
  notImplemented('reportOutcome')

/** The outcome when the budget is used up: status error, fix says to show the user and ask. */
export const budgetUsedOutcome: (used: number) => ToolOutcome = () =>
  notImplemented('budgetUsedOutcome')
