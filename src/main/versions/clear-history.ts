import { rm } from 'node:fs/promises'
import { join } from 'node:path'

/**
 * Permanently deletes every version except the current (highest) one, and the per-generation version trash
 * (architecture section 7). The current version, its number and its snapshot stay, so the next version still
 * takes the number after the highest remaining one (ADR 0010). Returns the removed ids, newest first.
 */
export async function clearVersionHistory(
  generationFolder: string,
  versionIds: readonly string[],
): Promise<string[]> {
  const removed = versionIds.slice(1) // newest first: the first is current
  for (const id of removed)
    await rm(join(generationFolder, 'versions', id), { recursive: true, force: true })
  await rm(join(generationFolder, '.trash'), { recursive: true, force: true })
  return [...removed]
}
