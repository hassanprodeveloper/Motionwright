/** Words too generic to identify an industry. */
const STOP = new Set([
  'app',
  'platform',
  'tool',
  'service',
  'general',
  'and',
  'the',
  'for',
  'of',
  'a',
  'an',
  'page',
  'system',
  'site',
  'management',
  'manager',
  'my',
  'in',
  'on',
  'to',
  'with',
])

/** Equivalent stems: a query word in a group also reaches the other words. */
const GROUPS: string[][] = [
  ['education', 'educational', 'learn', 'learning', 'course', 'school', 'study', 'lms', 'teach'],
  ['kid', 'child', 'children', 'childcare', 'baby', 'parenting', 'toddler'],
  ['fintech', 'finance', 'financial', 'crypto', 'banking', 'bank', 'payment', 'money'],
  ['restaurant', 'food', 'dining', 'cafe', 'bakery', 'eatery', 'bistro', 'recipe'],
  ['health', 'healthcare', 'medical', 'clinic', 'patient', 'telemedicine', 'wellness'],
  ['shop', 'store', 'ecommerce', 'commerce', 'retail', 'marketplace'],
  ['saas', 'software', 'startup'],
  ['game', 'gaming', 'esport'],
  ['travel', 'tourism', 'trip', 'hotel', 'hospitality', 'airline'],
  ['fitness', 'gym', 'workout', 'yoga', 'running'],
  ['property', 'realestate', 'real', 'estate', 'housing'],
]

export function stem(word: string): string {
  if (word.length > 4 && word.endsWith('ies')) return word.slice(0, -3) + 'y'
  if (word.length > 3 && word.endsWith('s') && !word.endsWith('ss')) return word.slice(0, -1)
  return word
}

/** Lowercase, split on non-alphanumerics, drop stop words and one-letter bits, stem. */
export function tokens(text: string): string[] {
  const out: string[] = []
  for (const raw of text.toLowerCase().split(/[^a-z0-9]+/)) {
    if (raw.length < 2 || STOP.has(raw)) continue
    const s = stem(raw)
    if (!out.includes(s)) out.push(s)
  }
  return out
}

const GROUP_OF = new Map<string, Set<string>>()
for (const g of GROUPS) {
  const stems = new Set(g.map(stem))
  for (const s of stems) GROUP_OF.set(s, new Set([...(GROUP_OF.get(s) ?? []), ...stems]))
}

/** Stems equivalent to `s` (excluding `s` itself). */
export function related(s: string): string[] {
  return [...(GROUP_OF.get(s) ?? [])].filter((x) => x !== s)
}
