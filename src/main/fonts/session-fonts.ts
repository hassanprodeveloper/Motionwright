import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'
import { FontCandidate } from '@shared/fonts'
import type { FontOrigin } from '@shared/fonts'

/** The font files of one brand session: `<session>/fonts/<id>.<ext>` and `fonts/index.json` (spec 048, task 7). */
export type SessionFonts = ReturnType<typeof createSessionFonts>

export type NewFont = {
  family: string
  ext: FontCandidate['ext']
  origin: FontOrigin
  bytes: Buffer
}

export function createSessionFonts(sessionDir: (sessionId: string) => string) {
  const dir = (id: string): string => join(sessionDir(id), 'fonts')
  const list = async (id: string): Promise<FontCandidate[]> => {
    try {
      return z
        .array(FontCandidate)
        .parse(JSON.parse(await readFile(join(dir(id), 'index.json'), 'utf8')))
    } catch {
      return []
    }
  }
  const same = (a: string, b: string): boolean => a.trim().toLowerCase() === b.trim().toLowerCase()
  return {
    list,
    /** The stored file for a family (case does not matter), if any. */
    find: async (id: string, family: string): Promise<FontCandidate | undefined> =>
      (await list(id)).find((f) => same(f.family, family)),
    /** Stores a file; a family keeps one file, so a new file for it replaces the old one. */
    add: async (id: string, font: NewFont): Promise<FontCandidate> => {
      const kept = (await list(id)).filter((f) => !same(f.family, font.family))
      const candidate = FontCandidate.parse({
        id: randomUUID(),
        family: font.family,
        ext: font.ext,
        origin: font.origin,
        file: '',
      })
      candidate.file = `${candidate.id}.${font.ext}`
      await mkdir(dir(id), { recursive: true })
      await writeFile(join(dir(id), candidate.file), font.bytes)
      const index = join(dir(id), 'index.json')
      await writeFile(`${index}.tmp`, JSON.stringify([...kept, candidate], null, 2))
      await rename(`${index}.tmp`, index)
      return candidate
    },
    pathOf: (id: string, font: FontCandidate): string => join(dir(id), font.file),
  }
}
