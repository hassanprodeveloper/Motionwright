import type { Checks } from '@shared/checks'

export type ChecksView = { label: string; isClean: boolean; messages: string[] }

const plural = (n: number, word: string): string => `${n} ${word}${n === 1 ? '' : 's'}`

/** The one line shown under a result about what the design guards did, and the details behind it. */
export function checksView(checks: Checks): ChecksView {
  const left = checks.errors + checks.warnings || checks.messages.length
  const fixed = checks.fixed > 0 ? `Fixed ${plural(checks.fixed, 'issue')} automatically` : ''
  const notes = left > 0 ? plural(left, 'note') : ''
  return {
    label: [fixed, notes].filter(Boolean).join(', ') || 'Checks passed',
    isClean: left === 0,
    messages: checks.messages,
  }
}
