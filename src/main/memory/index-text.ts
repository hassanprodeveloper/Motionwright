import { MEMORY_INDEX_MAX } from '@shared/memory'
import type { Memory } from '@shared/memory'
import { escapeTags } from '../security/escape-tags'

/** Length of the id handle shown to the agent; memory tools accept it in place of the full id. */
export const MEMORY_HANDLE_LENGTH = 8
const FIRST_LINE_MAX = 160

const oneLine = (text: string): string => text.replace(/\s+/g, ' ').trim()

const firstLine = (body: string): string => {
  const line = oneLine(body.split('\n').find((l) => l.trim() !== '') ?? '')
  return line.length > FIRST_LINE_MAX ? `${line.slice(0, FIRST_LINE_MAX - 1)}…` : line
}

const lineOf = (m: Memory): string =>
  escapeTags(
    `- ${m.id.slice(0, MEMORY_HANDLE_LENGTH)} ${m.kind} · ${oneLine(m.title)}: ${firstLine(m.body)}`,
  )

/**
 * The `<memory>` section of the bearings (spec 055 AC-4): one line per memory, newest updated first, at
 * most MEMORY_INDEX_MAX characters. When the cap cuts, the oldest are dropped and a note says more exist.
 * Memory text is escaped, so it cannot close or forge a tag. Empty list gives undefined (no section).
 */
export const memoryIndexText = (memories: readonly Memory[]): string | undefined => {
  if (memories.length === 0) return undefined
  const sorted = [...memories].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  const lines = sorted.map(lineOf)
  const note = (hidden: number): string =>
    `(${hidden} older memories not shown; call memory_read with an id or ask the user)`
  const kept: string[] = []
  let used = 0
  for (const line of lines) {
    // Keep room for the note in case this line is the last that fits.
    const reserve = kept.length + 1 < lines.length ? note(lines.length).length + 1 : 0
    if (used + line.length + 1 + reserve > MEMORY_INDEX_MAX) break
    kept.push(line)
    used += line.length + 1
  }
  const hidden = lines.length - kept.length
  return hidden > 0 ? [...kept, note(hidden)].join('\n') : kept.join('\n')
}
