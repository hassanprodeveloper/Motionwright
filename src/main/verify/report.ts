import { RESULT_SUMMARY_MAX } from '@shared/tools/manifest'
import type { ToolOutcome } from '@shared/tools/manifest'
import { MAX_LISTED_FINDINGS, MAX_VERIFY_PASSES } from '@shared/verify'
import type { VerifyFinding, VerifyReport } from '@shared/verify'

/** Errors first, then warnings; stable within a severity; duplicates (code + where + message) removed. */
export function sortFindings(findings: readonly VerifyFinding[]): VerifyFinding[] {
  const seen = new Set<string>()
  const unique = findings.filter((f) => {
    const key = `${f.code}|${f.where ?? ''}|${f.message}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
  return [
    ...unique.filter((f) => f.severity === 'error'),
    ...unique.filter((f) => f.severity === 'warning'),
  ]
}

const plural = (n: number, word: string): string => `${n} ${word}${n === 1 ? '' : 's'}`
const line = (f: VerifyFinding): string =>
  `- [${f.code}] ${f.message}${f.where ? ` (${f.where})` : ''}${f.fix ? ` → ${f.fix}` : ''}`

function nextStep(r: VerifyReport, errors: number): string {
  if (r.passesLeft === 0) {
    return 'That was the last automatic pass: show the user the result and the open issues, and ask how to go on.'
  }
  if (errors > 0) return 'Fix the errors in the sources, render again and verify the new version.'
  return 'No errors. Fix warnings if they matter, then show the user.'
}

/**
 * The agent-facing outcome of a verify pass: status ok, a summary that starts with "Pass N of 3", counts
 * errors and warnings, lists at most MAX_LISTED_FINDINGS findings as "- [code] message → fix", says how many
 * more there are, and ends with what to do next (fix and re-render; or, with 0 passes left, show the user).
 * `preview` is the contact sheet. Summary ≤ RESULT_SUMMARY_MAX.
 */
export function reportOutcome(report: VerifyReport): ToolOutcome {
  const sorted = sortFindings(report.findings)
  const errors = sorted.filter((f) => f.severity === 'error').length
  const head = `Pass ${report.pass} of ${MAX_VERIFY_PASSES}: ${plural(errors, 'error')}, ${plural(sorted.length - errors, 'warning')}.`
  const tail = nextStep(report, errors)
  const listed = sorted.slice(0, MAX_LISTED_FINDINGS)
  const more = sorted.length - listed.length
  const room = RESULT_SUMMARY_MAX - head.length - tail.length - 40
  const per = Math.max(60, Math.floor(room / Math.max(1, listed.length)) - 1)
  const lines = listed.map((f) => {
    const l = line(f)
    return l.length > per ? `${l.slice(0, per - 1)}…` : l
  })
  const parts = [head, ...lines, ...(more > 0 ? [`… and ${more} more.`] : []), tail]
  return {
    status: 'ok',
    summary: parts.join('\n').slice(0, RESULT_SUMMARY_MAX),
    handles: [{ outputId: report.outputId, versionId: report.versionId }],
    ...(report.contactSheet ? { preview: report.contactSheet } : {}),
  }
}

/** The outcome when the budget is used up: status error, fix says to show the user and ask. */
export function budgetUsedOutcome(used: number): ToolOutcome {
  return {
    status: 'error',
    error: `This output was already verified ${used} times since the user's last message (the limit is ${MAX_VERIFY_PASSES}).`,
    fix: 'Show the user the current result and the open issues, and ask how to go on.',
  }
}
