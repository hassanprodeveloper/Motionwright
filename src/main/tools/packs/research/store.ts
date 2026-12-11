import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'
import { PageRecord, ResearchRecord } from '@shared/research'
import { createSessionLock } from './lock'

/**
 * Per-session research files under `<sessionDir>/research/` (cache of searches and pages, the notice flag)
 * and the per-turn counters. Every read-check-write runs under the pack's per-session lock.
 */
export const researchLock = createSessionLock()

const Searches = z.record(z.string(), ResearchRecord)
const Pages = z.record(z.string(), PageRecord)
const Flags = z.object({ notice: z.boolean().default(false) })

const dir = (sessionDir: string): string => join(sessionDir, 'research')

async function load<T>(file: string, schema: z.ZodType<T>, empty: T): Promise<T> {
  try {
    return schema.parse(JSON.parse(await readFile(file, 'utf8')))
  } catch {
    return empty
  }
}

async function save(sessionDir: string, name: string, value: unknown): Promise<void> {
  await mkdir(dir(sessionDir), { recursive: true })
  await writeFile(join(dir(sessionDir), name), JSON.stringify(value), 'utf8')
}

export const readSearches = (sessionDir: string) =>
  load(join(dir(sessionDir), 'searches.json'), Searches, {})
export const writeSearches = (sessionDir: string, v: z.infer<typeof Searches>) =>
  save(sessionDir, 'searches.json', v)
export const readPages = (sessionDir: string) =>
  load(join(dir(sessionDir), 'pages.json'), Pages, {})
export const writePages = (sessionDir: string, v: z.infer<typeof Pages>) =>
  save(sessionDir, 'pages.json', v)

/** True the first time only: the first research block of a session carries the privacy notice. */
export async function takeNotice(sessionDir: string): Promise<boolean> {
  const flags = await load(join(dir(sessionDir), 'flags.json'), Flags, { notice: false })
  if (flags.notice) return false
  await save(sessionDir, 'flags.json', { notice: true })
  return true
}

const counts = new Map<string, number>()

/** Counts one use of `kind` in this turn; false when `max` was already reached. Call under the lock. */
export function useTurnSlot(turnId: string, kind: 'search' | 'page', max: number): boolean {
  const key = `${turnId}:${kind}`
  const n = counts.get(key) ?? 0
  if (n >= max) return false
  counts.set(key, n + 1)
  if (counts.size > 500) counts.delete(counts.keys().next().value as string)
  return true
}

export const queryKey = (query: string): string => query.trim().toLowerCase().replace(/\s+/g, ' ')
