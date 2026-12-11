import { randomUUID } from 'node:crypto'
import { copyFile, mkdir, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { Output, OutputVersion } from '@shared/outputs'

/** Reads `output.json`; undefined when it is missing, unreadable or invalid. */
export async function readOutput(dir: string): Promise<Output | undefined> {
  try {
    const parsed = Output.safeParse(JSON.parse(await readFile(join(dir, 'output.json'), 'utf8')))
    return parsed.success ? parsed.data : undefined
  } catch {
    return undefined
  }
}

/** Writes `output.json.tmp` then renames it, so a crash never leaves half a file. */
export async function writeOutput(dir: string, output: Output): Promise<Output> {
  const valid = Output.parse(output)
  const tmp = join(dir, `output.json.${randomUUID()}.tmp`)
  await writeFile(tmp, JSON.stringify(valid, null, 2))
  await rename(tmp, join(dir, 'output.json'))
  return valid
}

/**
 * Copies `files` into `<dir>/<versionId>/` and returns their paths relative to `dir`. A missing source
 * removes the half-made folder and throws a plain error.
 */
export async function copyVersion(
  dir: string,
  versionId: string,
  files: string[],
): Promise<string[]> {
  if (files.length === 0) throw new Error('A version needs at least one file.')
  const target = join(dir, versionId)
  await mkdir(target, { recursive: true })
  try {
    for (const file of files) await copyFile(file, join(target, basename(file)))
  } catch {
    await rm(target, { recursive: true, force: true })
    throw new Error('A file of this version could not be read, so nothing was saved.')
  }
  return files.map((f) => `${versionId}/${basename(f)}`)
}

/** Kept inside a trashed version folder so a restore can re-adopt it with its facts. */
export const VERSION_RECORD = '.version.json'

export const saveVersionRecord = (dir: string, version: OutputVersion): Promise<void> =>
  writeFile(join(dir, version.id, VERSION_RECORD), JSON.stringify(version))

/** The version in `<dir>/<id>/`: its saved record, else rebuilt from the files it holds. */
export async function readVersionRecord(
  dir: string,
  id: string,
  now: Date,
): Promise<OutputVersion> {
  const folder = join(dir, id)
  try {
    const saved = OutputVersion.parse(
      JSON.parse(await readFile(join(folder, VERSION_RECORD), 'utf8')),
    )
    await rm(join(folder, VERSION_RECORD), { force: true })
    return saved
  } catch {
    const names = (await readdir(folder)).filter((n) => n !== VERSION_RECORD).sort()
    return OutputVersion.parse({
      id,
      createdAt: now.toISOString(),
      files: names.map((n) => `${id}/${n}`),
    })
  }
}

export const versionNumber = (id: string): number => Number(id.slice(1))
