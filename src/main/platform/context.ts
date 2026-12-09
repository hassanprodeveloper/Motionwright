import type { Fact } from '@shared/platform'

/** The guide plus the official facts as plain text for the agent's context (spec 017). */
export function platformGuidanceText({ guide, facts }: { guide: string; facts: Fact[] }): string {
  const lines = facts.map((f) => `- ${f.text} (${f.url}, fetched ${f.fetched})`)
  return [
    guide,
    '',
    'Official facts (from YouTube help pages; the only limits you may state):',
    ...lines,
  ]
    .join('\n')
    .trim()
}
