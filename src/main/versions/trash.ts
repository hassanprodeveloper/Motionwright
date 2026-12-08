import { mkdir, rename } from 'node:fs/promises'
import { join } from 'node:path'

/**
 * Moves version folders to `<generation>/.trash/<timestamp>/vN` (ADR 0009, 0010). The trash is outside
 * `versions/`, so the app-media protocol cannot reach it. Expiry and undo belong to slice 16.
 */
export async function moveVersionsToTrash(
  generationFolder: string,
  versionIds: readonly string[],
  now: Date = new Date(),
): Promise<string> {
  const stamp = join(generationFolder, '.trash', now.toISOString().replace(/[:.]/g, '-'))
  await mkdir(stamp, { recursive: true })
  for (const id of versionIds) await rename(join(generationFolder, 'versions', id), join(stamp, id))
  return stamp
}
