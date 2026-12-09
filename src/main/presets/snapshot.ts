import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { DestinationId } from '@shared/generation'
import { presetOf } from '@shared/presets'
import { DestinationPreset } from '@shared/presets/schema'

const file = (generationDir: string): string => join(generationDir, 'preset.json')

/** Gives the generation its own copy of the preset so an app update never changes it (ADR 0010). */
export async function writeSnapshot(
  generationDir: string,
  preset: DestinationPreset,
): Promise<void> {
  await writeFile(file(generationDir), JSON.stringify(preset, null, 2))
}

/**
 * The preset a generation was made with. A generation made before presets existed (or with a damaged file)
 * gets the current preset on this first read, and keeps it from then on.
 */
export async function readPreset(
  generationDir: string,
  destination: DestinationId,
): Promise<DestinationPreset> {
  try {
    const saved = DestinationPreset.parse(JSON.parse(await readFile(file(generationDir), 'utf8')))
    if (saved.id === destination) return saved
  } catch {
    // fall through to the backfill
  }
  const current = presetOf(destination)
  await writeSnapshot(generationDir, current)
  return current
}
