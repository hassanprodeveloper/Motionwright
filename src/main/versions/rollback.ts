import { cp, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { GenerationSettings } from '@shared/generation'
import type { Version } from '@shared/version'
import { moveVersionsToTrash } from './trash'

/** Makes version `to` current again; see `VersionStore.rollback`. `all` is newest first. */
export async function rollbackVersions(
  folder: string,
  versionDir: string,
  all: Version[],
  to: string,
): Promise<string[]> {
  const target = all.find((v) => v.id === to)
  if (!target) throw new Error(`Version ${to} does not exist.`)
  if (all[0]?.id === to) throw new Error(`${to} is already the current version.`)
  const removed = all.filter((v) => v.number > target.number).map((v) => v.id)
  const settingsFile = join(folder, 'settings.json')
  const locked = GenerationSettings.parse(JSON.parse(await readFile(settingsFile, 'utf8')))
  const snapshot = GenerationSettings.parse(
    JSON.parse(await readFile(join(versionDir, 'settings.json'), 'utf8')),
  )
  await moveVersionsToTrash(folder, removed)
  await rm(join(folder, 'composition'), { recursive: true, force: true })
  await cp(join(versionDir, 'composition'), join(folder, 'composition'), { recursive: true })
  await cp(join(versionDir, 'brief.md'), join(folder, 'brief.md'))
  const restored = { ...snapshot, kind: locked.kind, destination: locked.destination }
  await writeFile(settingsFile, JSON.stringify(GenerationSettings.parse(restored), null, 2))
  return removed
}
