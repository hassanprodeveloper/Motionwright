import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { GenerationSettings } from '@shared/generation'
import type { VersionDetail } from '@shared/version'

async function walk(dir: string, prefix = ''): Promise<string[]> {
  const entries = await readdir(join(dir, prefix), { withFileTypes: true })
  const nested = await Promise.all(
    entries
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((e) => (e.isDirectory() ? walk(dir, `${prefix}${e.name}/`) : [prefix + e.name])),
  )
  return nested.flat()
}

/** The settings snapshot and the file list of one version folder. */
export async function readDetail(versionDir: string): Promise<VersionDetail> {
  return {
    settings: GenerationSettings.parse(
      JSON.parse(await readFile(join(versionDir, 'settings.json'), 'utf8')),
    ),
    files: (await walk(versionDir)).filter((f) => f !== 'version.json'),
  }
}
