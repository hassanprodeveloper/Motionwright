import { IndustryRowSchema, type IndustryRow } from './schema'
import { tokens } from './words'
import { ROWS_1 } from './rows-1'
import { ROWS_2 } from './rows-2'
import { ROWS_3 } from './rows-3'
import { ROWS_4 } from './rows-4'

/** "SaaS (General)" -> "saas-general"; "Q&A Community" -> "q-a-community". */
export function normaliseKey(label: string): string {
  return label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/** Parse one `type|primary|secondary|accent|background|foreground|reason` line. */
export function parseRow(line: string): IndustryRow {
  const [label = '', primary, secondary, accent, background, foreground, ...rest] = line.split('|')
  return IndustryRowSchema.parse({
    key: normaliseKey(label),
    label,
    primary,
    secondary,
    accent,
    background,
    foreground,
    reason: rest.join('|'),
    keywords: tokens(label),
  })
}

function build(): readonly IndustryRow[] {
  const rows = [...ROWS_1, ...ROWS_2, ...ROWS_3, ...ROWS_4].map(parseRow)
  const seen = new Set<string>()
  for (const r of rows) {
    if (seen.has(r.key)) throw new Error(`duplicate industry key: ${r.key}`)
    seen.add(r.key)
  }
  return rows
}

/** The whole offline table, validated at load. */
export const INDUSTRY_TABLE: readonly IndustryRow[] = build()
