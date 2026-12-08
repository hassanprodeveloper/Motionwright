import { copyFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { GenerationStore } from '../generations/store'
import type { VersionStore } from '../versions/store'

/** Asks the user where to save. Returns the chosen path, or undefined when they cancel. Opened by main. */
export type SaveDialog = (options: { defaultName: string }) => Promise<string | undefined>

type Deps = { generations: GenerationStore; versions: VersionStore; dialog: SaveDialog }

// eslint-disable-next-line no-control-regex
const UNSAFE = /[\\/:*?"<>|\u0000-\u001f]/g

/** A file name that is valid on every platform: unsafe characters become one dash. */
const safeName = (title: string): string =>
  title.replace(UNSAFE, '-').replace(/-{2,}/g, '-').replace(/^-|-$/g, '').trim() || 'video'

/**
 * Copies a version's video (the final, else the draft) to a place the user picks (ADR 0009). No format
 * conversion. The renderer never sees paths or dialogs.
 */
export async function exportVideo(
  { generations, versions, dialog }: Deps,
  id: string,
  versionId?: string,
): Promise<{ saved: boolean }> {
  const generation = await generations.get(id)
  if (!generation) throw new Error('This generation does not exist.')
  const version = versionId ? await versions.get(id, versionId) : await versions.current(id)
  if (versionId && !version) throw new Error(`Version ${versionId} does not exist.`)
  if (!version) throw new Error('There is no video to export yet.')
  const chosen = await dialog({ defaultName: `${safeName(generation.title)} ${version.id}.mp4` })
  if (!chosen) return { saved: false }
  await copyFile(join(generations.folder(id), version.outputFile ?? version.draftFile), chosen)
  return { saved: true }
}
