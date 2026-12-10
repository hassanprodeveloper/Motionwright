import { randomUUID } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'
import { Candidate } from '@shared/brand-session'

export type NewCandidate = {
  kind: Candidate['kind']
  ext: 'png' | 'jpg' | 'webp' | 'svg' | 'ttf' | 'otf' | 'woff2'
  bytes: Uint8Array
  host?: string
  width?: number
  height?: number
  label?: string
  idea?: string
  font?: Candidate['font']
}

const ID = /^[0-9a-f-]{36}$/

/** Logo candidates of one session: files in `candidates/` plus an index. Previews use `app-media://brand-session/`. */
export function createCandidates(
  dirOf: (id: string) => string,
  touch: (id: string) => Promise<void>,
) {
  const folder = (id: string): string => join(dirOf(id), 'candidates')
  const index = (id: string): string => join(folder(id), 'index.json')
  const read = async (id: string): Promise<Candidate[]> => {
    try {
      return z.array(Candidate).parse(JSON.parse(await readFile(index(id), 'utf8')))
    } catch {
      return []
    }
  }
  return {
    candidates: read,
    addCandidate: async (id: string, c: NewCandidate): Promise<Candidate> => {
      const cid = randomUUID()
      const record: Candidate = {
        id: cid,
        kind: c.kind,
        file: `${cid}.${c.ext}`,
        previewUrl: `app-media://brand-session/${id}/${cid}.${c.ext}`,
        ...(c.host ? { host: c.host } : {}),
        ...(c.width ? { width: c.width, height: c.height } : {}),
        ...(c.label ? { label: c.label } : {}),
        ...(c.idea ? { idea: c.idea } : {}),
        ...(c.font ? { font: c.font } : {}),
      }
      await mkdir(folder(id), { recursive: true })
      await writeFile(join(folder(id), record.file), c.bytes)
      await writeFile(index(id), JSON.stringify([...(await read(id)), record]))
      await touch(id)
      return record
    },
    /** Absolute path of a known candidate's file, or undefined. A made-up id never reaches the disk. */
    candidatePath: async (id: string, candidateId: string): Promise<string | undefined> => {
      if (!ID.test(candidateId)) return undefined
      const found = (await read(id)).find((c) => c.id === candidateId)
      return found ? join(folder(id), found.file) : undefined
    },
    /** The PNG the renderer made from an uploaded logo (what node-vibrant reads). */
    saveRaster: (id: string, candidateId: string, png: Uint8Array) =>
      writeFile(join(folder(id), `${candidateId}.raster.png`), png),
    /** The newest uploaded logo's raster, if the renderer sent one. */
    latestRaster: async (id: string): Promise<Uint8Array | undefined> => {
      const uploads = (await read(id)).filter((c) => c.kind === 'upload').reverse()
      for (const u of uploads) {
        try {
          return new Uint8Array(await readFile(join(folder(id), `${u.id}.raster.png`)))
        } catch {
          continue
        }
      }
      return undefined
    },
  }
}
