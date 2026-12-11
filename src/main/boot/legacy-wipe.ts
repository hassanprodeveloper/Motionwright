import { access, mkdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

/**
 * Folders of the generation-based app, deleted once without migration (ADR 0023, PRD R9). Never
 * `kits/` (W5's new brand kits) or anything else.
 */
export const LEGACY_FOLDERS = ['generations', 'brand-sessions', 'brand-kits'] as const
/** Written after the wipe; while it exists the wipe never runs again. */
export const WIPE_MARKER = '.harness-wipe-v1'

/**
 * AC-17 (built in Phase 0, BUILD-PLAN step 4). Runs first at boot, before `queue.recover()`. Deletes `<data>/{generations,brand-sessions,brand-kits}` (missing folders are fine) and
 * writes `<data>/.harness-wipe-v1` with the time. Returns false without touching anything when the
 * marker exists.
 */
export async function wipeLegacyData(dataDir: string): Promise<boolean> {
  const marker = join(dataDir, WIPE_MARKER)
  const isDone = await access(marker).then(
    () => true,
    () => false,
  )
  if (isDone) return false
  for (const folder of LEGACY_FOLDERS)
    await rm(join(dataDir, folder), { recursive: true, force: true })
  await mkdir(dataDir, { recursive: true }) // first launch: the folder does not exist yet
  await writeFile(marker, new Date().toISOString())
  return true
}
