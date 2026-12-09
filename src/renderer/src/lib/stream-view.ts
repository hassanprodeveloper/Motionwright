const SUMMARY_MAX = 80

/** The last non-empty line of the reasoning, shortened: what shows next to a collapsed "Thought". */
export function thinkingSummary(text: string): string {
  const line = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .pop()
  if (!line) return ''
  return line.length > SUMMARY_MAX ? `${line.slice(0, SUMMARY_MAX - 1)}…` : line
}
