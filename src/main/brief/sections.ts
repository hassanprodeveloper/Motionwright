/** The `##` sections of a Markdown body, by heading. Text before the first `##` (an optional `#` title) is ignored. */
export function sectionsOf(body: string): Map<string, string> {
  const out = new Map<string, string>()
  let current: string | undefined
  let lines: string[] = []
  const close = (): void => {
    if (current !== undefined && !out.has(current)) out.set(current, lines.join('\n').trim())
  }
  for (const line of body.split(/\r?\n/)) {
    const h = /^##[ \t]+(.+?)[ \t]*$/.exec(line)
    if (h) {
      close()
      current = h[1]
      lines = []
    } else lines.push(line)
  }
  close()
  return out
}

/** `- Key: value` lines of a section as a map with lowercase keys. */
export function keyValues(text: string): Map<string, string> {
  const out = new Map<string, string>()
  for (const line of text.split('\n')) {
    const m = /^- ([^:]+):[ \t]*(.*)$/.exec(line.trim())
    if (m?.[1] && !out.has(m[1].toLowerCase())) out.set(m[1].toLowerCase(), (m[2] ?? '').trim())
  }
  return out
}
