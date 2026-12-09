import type { BriefCheck } from '@shared/design-brief'

/** A pasted text is a design brief when its front matter has the `motionwright:` key (spec 014). */
export function looksLikeBrief(text: string): boolean {
  const m = /^\s*---\r?\n([\s\S]*?)\r?\n---/.exec(text)
  return m !== null && /^motionwright:/m.test(m[1] ?? '')
}

export type BriefStatus = { type: 'success' | 'error'; message: string }

const SHOWN = 3

/** What the field under a pasted brief says: the summary when valid, which parts failed when not. */
export function briefStatus(text: string, check: BriefCheck | undefined): BriefStatus | undefined {
  if (!text.trim() || !check) return undefined
  if (check.ok) return { type: 'success', message: check.summary }
  const more = check.errors.length - SHOWN
  const shown = check.errors.slice(0, SHOWN).join('; ')
  return { type: 'error', message: more > 0 ? `${shown}; and ${more} more` : shown }
}

/** The chat message sent after a brief was applied: names it, never carries its text. */
export function applyMessage(name: string, notices: readonly string[]): string {
  const left = notices.length ? ` Left out: ${notices.join(' ')}` : ''
  return `I applied the design brief "${name}". Reuse its look for this generation.${left}`
}
