import { cp, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { GenerationSettings } from '@shared/generation'

/**
 * Makes a version's composition, brief and editable settings the working copy of the generation. Kind and
 * destination never change (ADR 0010). Used by roll back and when trashed versions come back.
 */
export async function adoptVersion(generationFolder: string, versionFolder: string): Promise<void> {
  const settingsFile = join(generationFolder, 'settings.json')
  const locked = GenerationSettings.parse(JSON.parse(await readFile(settingsFile, 'utf8')))
  const snapshot = GenerationSettings.parse(
    JSON.parse(await readFile(join(versionFolder, 'settings.json'), 'utf8')),
  )
  await rm(join(generationFolder, 'composition'), { recursive: true, force: true })
  await cp(join(versionFolder, 'composition'), join(generationFolder, 'composition'), {
    recursive: true,
  })
  await cp(join(versionFolder, 'brief.md'), join(generationFolder, 'brief.md'))
  const restored = { ...snapshot, kind: locked.kind, destination: locked.destination }
  await writeFile(settingsFile, JSON.stringify(GenerationSettings.parse(restored), null, 2))
}
