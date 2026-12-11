import { readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'
import { VersionId } from '@shared/outputs'
import type { Output } from '@shared/outputs'
import type { TrashStore } from '../assets/trash/store'
import { readVersionRecord, saveVersionRecord, versionNumber } from './output-file'

const isVersionDir = (name: string): boolean => /^v[1-9]\d*$/.test(name)

/** Extra facts on a `versions` trash item, so its restore hook knows which output to re-adopt. */
export const VersionsExtraSchema = z.object({
  sessionId: z.uuid(),
  outputId: z.uuid(),
  versions: z.array(VersionId),
})
export type VersionsExtra = z.infer<typeof VersionsExtraSchema>

/**
 * Moves the versions newer than `to` (folder `dir`) to one `versions` trash item and returns the output
 * with `to` current. `lastVersion` is kept, so numbers are never reused.
 */
export async function rollbackOutput(
  dir: string,
  o: Output,
  to: VersionId,
  trash: Pick<TrashStore, 'putMany'>,
  updatedAt: string,
): Promise<Output> {
  if (!o.versions.some((v) => v.id === to)) throw new Error(`Version ${to} does not exist.`)
  if (o.current === to) throw new Error(`Version ${to} is already current.`)
  const n = versionNumber(to)
  const newer = o.versions.filter((v) => versionNumber(v.id) > n)
  for (const v of newer) await saveVersionRecord(dir, v)
  const ids = newer.map((v) => v.id)
  const label = ids.length > 1 ? `${ids[0] ?? ''}–${ids.at(-1) ?? ''}` : (ids[0] ?? '')
  const extra: VersionsExtra = { sessionId: o.sessionId, outputId: o.id, versions: ids }
  await trash.putMany(
    ids.map((id) => join(dir, id)),
    { kind: 'versions', title: `${o.title} ${label}`, extra },
  )
  const kept = o.versions.filter((v) => versionNumber(v.id) <= n)
  return { ...o, current: to, versions: kept, updatedAt }
}

/** Re-reads `v<n>/` folders that came back from the trash; the highest version becomes current. */
export async function adoptOutput(dir: string, o: Output, now: Date): Promise<Output> {
  const known = new Set(o.versions.map((v) => v.id))
  const found = (await readdir(dir)).filter((n) => isVersionDir(n) && !known.has(n))
  const back = await Promise.all(found.map((id) => readVersionRecord(dir, id, now)))
  const versions = [...o.versions, ...back].sort(
    (a, b) => versionNumber(a.id) - versionNumber(b.id),
  )
  const current = versions.at(-1)?.id ?? o.current
  return {
    ...o,
    versions,
    current,
    lastVersion: Math.max(o.lastVersion, versionNumber(current)),
    updatedAt: now.toISOString(),
  }
}
