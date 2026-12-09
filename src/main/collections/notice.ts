import { readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const NAME = 'collection-notice.txt'

/** Keeps one line for the chat to show when it opens: what a new item could not take from its collection. */
export const writeNotice = (folder: string, lines: readonly string[]): Promise<void> =>
  writeFile(join(folder, NAME), lines.join(' '))

/** Reads the notice once and removes it. */
export async function takeNotice(folder: string): Promise<string | undefined> {
  try {
    const text = (await readFile(join(folder, NAME), 'utf8')).trim()
    await rm(join(folder, NAME), { force: true })
    return text || undefined
  } catch {
    return undefined
  }
}
