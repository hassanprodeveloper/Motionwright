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

/** Input shown on expand: strings as they are, anything else as indented JSON. */
export function toolInputText(input: unknown): string {
  if (input === undefined || input === null) return ''
  if (typeof input === 'string') return input
  try {
    return JSON.stringify(input, null, 2)
  } catch {
    return ''
  }
}

const readable = (name: string): string => {
  const bare = name.replace(/^mcp__[^_]+(?:_[^_]+)*__/, '').replace(/_/g, ' ')
  return bare.charAt(0).toUpperCase() + bare.slice(1)
}

/** "Web search: kinetic type" from a tool name and its input; the first short string value becomes the hint. */
export function toolLabel(name: string, input: unknown): string {
  const first =
    input && typeof input === 'object'
      ? Object.values(input).find((v): v is string => typeof v === 'string' && v.length > 0)
      : typeof input === 'string'
        ? input
        : undefined
  const hint = first && first.length > 48 ? `${first.slice(0, 47)}…` : first
  return hint ? `${readable(name)}: ${hint}` : readable(name)
}
