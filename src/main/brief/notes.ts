import { randomUUID } from 'node:crypto'
import { readFile, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { DESIGN_NOTES_MAX, NOTE_LINE_MAX } from '@shared/design-brief'

/**
 * The agent's design notes of one generation (spec 014): one `- line` per design decision, written only through
 * the `note_design` tool. The file is capped; the oldest lines go first.
 */
const file = (folder: string): string => join(folder, 'design-notes.md')

export async function readDesignNotes(folder: string): Promise<string[]> {
  try {
    return (await readFile(file(folder), 'utf8'))
      .split('\n')
      .filter((l) => l.startsWith('- '))
      .map((l) => l.slice(2))
  } catch {
    return []
  }
}

export async function appendDesignNote(folder: string, text: string): Promise<void> {
  const line = text.replace(/\s+/g, ' ').trim().slice(0, NOTE_LINE_MAX)
  if (!line) return
  const lines = [...(await readDesignNotes(folder)), line]
  const size = (): number => lines.reduce((n, l) => n + l.length + 3, 0)
  while (lines.length > 1 && size() > DESIGN_NOTES_MAX) lines.shift()
  const temp = join(folder, `.design-notes-${randomUUID()}.tmp`)
  await writeFile(temp, lines.map((l) => `- ${l}\n`).join(''))
  await rename(temp, file(folder))
}
