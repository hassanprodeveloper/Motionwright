import type { FormField } from '@shared/blocks'
import type { DestinationPreset, Question } from '@shared/presets/schema'

/** Start-form field names of destination questions; the prefix keeps them apart from the common fields. */
export const QUESTION_PREFIX = 'q_'
const VALID_ID = /^[A-Za-z][A-Za-z0-9]*$/

const toField = (q: Question): FormField => {
  const name = `${QUESTION_PREFIX}${q.id}`
  if (q.kind === 'toggle') return { kind: 'toggle', name, label: q.label }
  if (q.kind === 'select' && q.options?.length)
    return { kind: 'select', name, label: q.label, options: q.options }
  // The form has no number field: a number question is a short text field.
  return { kind: 'text', name, label: q.label }
}

/** The form fields of a preset's questions. A question the builder cannot use is skipped and the reason logged. */
export function questionFields(
  preset: DestinationPreset,
  warn: (reason: string) => void = console.warn,
): FormField[] {
  const seen = new Set<string>()
  const fields: FormField[] = []
  for (const q of preset.questions) {
    if (!VALID_ID.test(q.id)) warn(`Question "${q.id}" of ${preset.id} ignored: not a valid id.`)
    else if (seen.has(q.id)) warn(`Question "${q.id}" of ${preset.id} ignored: duplicate id.`)
    else {
      seen.add(q.id)
      fields.push(toField(q))
    }
  }
  return fields
}

/** The answers as brief lines (`brief.md`). They are notes for the agent and never change locked fields. */
export function briefFromAnswers(
  preset: DestinationPreset,
  values: Record<string, string | boolean>,
): string {
  const lines: string[] = []
  for (const q of preset.questions) {
    const v = values[`${QUESTION_PREFIX}${q.id}`]
    if (v === true) lines.push(`- ${q.label}: yes`)
    else if (typeof v === 'string' && v.trim() !== '') lines.push(`- ${q.label}: ${v.trim()}`)
  }
  return lines.length ? `Destination answers:\n${lines.join('\n')}` : ''
}
