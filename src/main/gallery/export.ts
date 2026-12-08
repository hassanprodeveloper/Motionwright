import { copyFile, mkdir } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { mediaOf } from '@shared/still'
import type { GenerationStore } from '../generations/store'
import type { VersionStore } from '../versions/store'

/** Asks the user where to save. Returns the chosen path, or undefined when they cancel. Opened by main. */
export type SaveDialog = (options: {
  defaultName: string
  /** File type of the saved file, without the dot. Videos when absent. */
  extension?: 'mp4' | 'png' | 'pdf'
}) => Promise<string | undefined>

/** Asks the user for a folder. Returns the chosen folder, or undefined when they cancel. Opened by main. */
export type FolderDialog = () => Promise<string | undefined>

type Deps = {
  generations: GenerationStore
  versions: VersionStore
  dialog: SaveDialog
  /** Needed to export a slider (its slides go into a folder). */
  folder?: FolderDialog
}

// eslint-disable-next-line no-control-regex
const UNSAFE = /[\\/:*?"<>|\u0000-\u001f]/g

/** A file name that is valid on every platform: unsafe characters become one dash. */
const safeName = (title: string): string =>
  title.replace(UNSAFE, '-').replace(/-{2,}/g, '-').replace(/^-|-$/g, '').trim() || 'video'

/**
 * Copies a version's deliverable to a place the user picks (ADR 0009): a video (the final, else the draft),
 * a PNG, a PDF, or a slider's slides into a new folder. No format conversion. The renderer never sees paths or dialogs.
 */
export async function exportVideo(
  { generations, versions, dialog, folder }: Deps,
  id: string,
  versionId?: string,
): Promise<{ saved: boolean }> {
  const generation = await generations.get(id)
  if (!generation) throw new Error('This generation does not exist.')
  const version = versionId ? await versions.get(id, versionId) : await versions.current(id)
  if (versionId && !version) throw new Error(`Version ${versionId} does not exist.`)
  if (!version) throw new Error('There is no video to export yet.')
  const base = `${safeName(generation.title)} ${version.id}`
  const root = generations.folder(id)
  const media = mediaOf(version)
  if (media === 'slider') {
    if (!folder) throw new Error('Exporting slides needs a folder to save them in.')
    const chosen = await folder()
    if (!chosen) return { saved: false }
    const target = join(chosen, base)
    await mkdir(target, { recursive: true })
    for (const file of version.outputFiles ?? [version.draftFile])
      await copyFile(join(root, file), join(target, basename(file)))
    return { saved: true }
  }
  const extension = media === 'image' ? 'png' : media === 'pdf' ? 'pdf' : undefined
  const chosen = await dialog({
    defaultName: `${base}.${extension ?? 'mp4'}`,
    ...(extension ? { extension } : {}),
  })
  if (!chosen) return { saved: false }
  await copyFile(join(root, version.outputFile ?? version.draftFile), chosen)
  return { saved: true }
}
