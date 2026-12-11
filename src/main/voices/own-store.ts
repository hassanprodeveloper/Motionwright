import { randomUUID } from 'node:crypto'
import { copyFile, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'
import { EntryName } from '@shared/voices'

const Record = z.object({
  id: z.uuid(),
  name: EntryName,
  seconds: z.number().positive(),
  createdAt: z.string(),
  /** When the user confirmed they have the right to use this voice (ADR 0027). */
  rightsConfirmedAt: z.string(),
})
export type OwnRecord = z.infer<typeof Record>
const Index = z.array(Record)

export const OWN_VOICES_DIR = 'own-voices'

/** The user's own voices on disk: `<dir>/index.json` plus one `<id>.wav` (mono 24 kHz) each. */
export function createOwnStore(dir: string) {
  const index = join(dir, 'index.json')
  const read = async (): Promise<OwnRecord[]> => {
    try {
      return Index.parse(JSON.parse(await readFile(index, 'utf8')))
    } catch {
      return []
    }
  }
  const write = async (all: OwnRecord[]): Promise<void> => {
    await mkdir(dir, { recursive: true })
    await writeFile(`${index}.part`, JSON.stringify(all), 'utf8')
    await rename(`${index}.part`, index)
  }
  return {
    list: read,
    get: async (id: string) => (await read()).find((r) => r.id === id),
    /** Absolute path of the voice's wav (it may not exist for an unknown id). */
    filePath: (id: string) => join(dir, `${id}.wav`),
    add: async (input: Omit<OwnRecord, 'id'> & { source: string }): Promise<OwnRecord> => {
      const { source, ...rest } = input
      const record = Record.parse({ id: randomUUID(), ...rest })
      await mkdir(dir, { recursive: true })
      await copyFile(source, join(dir, `${record.id}.wav`))
      await write([...(await read()), record])
      return record
    },
    rename: async (id: string, name: string): Promise<OwnRecord | undefined> => {
      const all = await read()
      const found = all.find((r) => r.id === id)
      if (!found) return undefined
      const next = { ...found, name }
      await write(all.map((r) => (r.id === id ? next : r)))
      return next
    },
    remove: async (id: string): Promise<void> => {
      await write((await read()).filter((r) => r.id !== id))
      await rm(join(dir, `${id}.wav`), { force: true })
    },
  }
}
export type OwnStore = ReturnType<typeof createOwnStore>
