import type { IndustryMatch, IndustryQuery, IndustryRow } from './schema'
import { INDUSTRY_TABLE } from './table'
import { related, tokens } from './words'

const EXACT = 3
const SYNONYM = 1
const ATTRIBUTE_FACTOR = 0.5
const KEY_BONUS = 5

function hit(word: string, keywords: readonly string[]): number {
  if (keywords.includes(word)) return EXACT
  return related(word).some((r) => keywords.includes(r)) ? SYNONYM : 0
}

function scoreRow(row: IndustryRow, industry: string[], attributes: string[], text: string) {
  let score = 0
  let matched = 0
  for (const w of industry) {
    const h = hit(w, row.keywords)
    if (h > 0) matched++
    score += h
  }
  for (const w of attributes) score += hit(w, row.keywords) * ATTRIBUTE_FACTOR
  if (score === 0) return 0
  // Prefer rows whose label is fully covered (SaaS beats Micro SaaS for "saas").
  score += matched / row.keywords.length
  if (text.length > 0 && (row.key === text || row.label.toLowerCase() === text)) score += KEY_BONUS
  return score
}

/**
 * Ranked industry rows for a free-text industry and optional mood words.
 * Deterministic: score descending, then key ascending. An unknown industry
 * returns [] so callers fall back to mood rules.
 */
export function matchIndustry(query: IndustryQuery): IndustryMatch[] {
  const industry = tokens(query.industry ?? '')
  const attributes = tokens((query.attributes ?? []).join(' '))
  if (industry.length === 0 && attributes.length === 0) return []
  const text = (query.industry ?? '').trim().toLowerCase()
  const out: IndustryMatch[] = []
  for (const row of INDUSTRY_TABLE) {
    const score = scoreRow(row, industry, attributes, text)
    if (score <= 0) continue
    out.push({
      key: row.key,
      label: row.label,
      seeds: { primary: row.primary, secondary: row.secondary, accent: row.accent },
      reason: row.reason,
      background: row.background,
      foreground: row.foreground,
      score,
    })
  }
  return out.sort((a, b) => b.score - a.score || a.key.localeCompare(b.key))
}
