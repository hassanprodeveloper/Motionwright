import { randomUUID } from 'node:crypto'
import { mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { Job } from '@shared/jobs'

/**
 * Jobs on disk: one file per job at `<data>/jobs/<id>.json` (ADR 0022, files only per ADR 0002).
 * Writes go to `<id>.json.tmp` then rename, so a crash never leaves half a file.
 */
export type JobStore = {
  /** Validates with the `Job` schema (throws on an invalid job), then writes. */
  save: (job: Job) => Promise<void>
  /** `undefined` when missing or unreadable. */
  get: (id: string) => Promise<Job | undefined>
  /** Every readable job; corrupt files and leftover `.tmp` files are skipped. Order not defined. */
  list: () => Promise<Job[]>
  /** Deletes the job file (pruning); a missing file is fine. */
  remove: (id: string) => Promise<void>
}

const SAFE_ID = /^[0-9a-f-]{36}$/i

export function createJobStore(dataDir: string): JobStore {
  const dir = join(dataDir, 'jobs')
  const fileOf = (id: string): string | undefined =>
    SAFE_ID.test(id) ? join(dir, `${id}.json`) : undefined

  const read = async (file: string): Promise<Job | undefined> => {
    try {
      const parsed = Job.safeParse(JSON.parse(await readFile(file, 'utf8')))
      return parsed.success ? parsed.data : undefined
    } catch {
      return undefined
    }
  }

  return {
    save: async (job) => {
      const valid = Job.parse(job)
      const file = fileOf(valid.id)
      if (!file) throw new Error(`Invalid job id: ${valid.id}`)
      await mkdir(dir, { recursive: true })
      const tmp = `${file}.${randomUUID()}.tmp`
      await writeFile(tmp, JSON.stringify(valid, null, 2))
      await rename(tmp, file)
    },
    get: async (id) => {
      const file = fileOf(id)
      return file ? read(file) : undefined
    },
    list: async () => {
      let names: string[]
      try {
        names = await readdir(dir)
      } catch {
        return []
      }
      const jobs = await Promise.all(
        names.filter((n) => n.endsWith('.json')).map((n) => read(join(dir, n))),
      )
      return jobs.filter((j): j is Job => j !== undefined)
    },
    remove: async (id) => {
      const file = fileOf(id)
      if (file) await rm(file, { force: true })
    },
  }
}
