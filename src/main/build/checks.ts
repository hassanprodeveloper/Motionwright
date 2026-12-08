import { MAX_CHECK_MESSAGES } from '@shared/checks'
import type { Checks, Finding } from '@shared/checks'

const key = (f: Finding): string => `${f.code}|${f.file ?? ''}|${f.message}`

/**
 * The short summary shown with a result. `before` is what the first check found when it asked for the one
 * automatic fix pass; findings of it that are gone now count as fixed.
 */
export function summarizeChecks(input: {
  before?: readonly Finding[]
  now: readonly Finding[]
  notes: readonly string[]
}): Checks {
  const { before = [], now, notes } = input
  const left = new Set(now.map(key))
  const errors = now.filter((f) => f.severity === 'error')
  const warnings = now.filter((f) => f.severity === 'warning')
  return {
    errors: errors.length,
    warnings: warnings.length,
    fixed: before.filter((f) => !left.has(key(f))).length,
    messages: [...errors, ...warnings]
      .map((f) => f.message)
      .concat(notes)
      .slice(0, MAX_CHECK_MESSAGES),
  }
}

/** The tool error that asks the agent for the one fix pass. */
export function fixRequest(findings: readonly Finding[]): string {
  const lines = findings.map((f) => {
    const place = f.file ? ` (${f.file}${f.line ? `:${f.line}` : ''})` : ''
    return `- [${f.severity}] ${f.message}${place}${f.fixHint ? ` Fix: ${f.fixHint}` : ''}`
  })
  return [
    'The composition was checked before rendering and has problems:',
    ...lines,
    'Fix the errors with write_files, then call render again. The next render goes ahead even if something is left.',
  ].join('\n')
}
