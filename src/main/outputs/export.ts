import { copyFile, mkdir } from 'node:fs/promises'
import { basename, extname, join } from 'node:path'
import type { Output, VersionId } from '@shared/outputs'
import { safeFileName } from './paths'

/** Asks the user where to save one file; undefined when they cancel. Opened by main. */
export type SaveDialog = (options: {
  defaultName: string
  extension: string
}) => Promise<string | undefined>
/** Asks the user for a folder; undefined when they cancel. Opened by main. */
export type FolderDialog = () => Promise<string | undefined>

export type ExportDeps = {
  /** Absolute path of a file of the output (see `OutputStore.absolutePath`). */
  absolutePath: (relative: string) => string
  dialog: SaveDialog
  folder: FolderDialog
}

/**
 * Copies a version to a place the user picks (ADR 0009), no format conversion. One file: save dialog with
 * `<safe title> <vN>.<ext>`. Several files (pdf pages, slides, a brand kit): folder dialog, then a new
 * `<safe title> <vN>/` folder holding every file. Cancel gives `{ saved: false }`. The current version when
 * `versionId` is absent; an unknown version throws a plain error.
 */
export const exportOutput = async (
  deps: ExportDeps,
  output: Output,
  versionId?: VersionId,
): Promise<{ saved: boolean }> => {
  const id = versionId ?? output.current
  const version = output.versions.find((v) => v.id === id)
  if (!version) throw new Error(`Version ${id} does not exist.`)
  const base = `${safeFileName(output.title)} ${version.id}`
  const [main, ...rest] = version.files
  if (main && rest.length === 0) {
    const extension = extname(main).slice(1)
    const target = await deps.dialog({ defaultName: `${base}.${extension}`, extension })
    if (!target) return { saved: false }
    await copyFile(deps.absolutePath(main), target)
    return { saved: true }
  }
  const chosen = await deps.folder()
  if (!chosen) return { saved: false }
  const target = join(chosen, base)
  await mkdir(target, { recursive: true })
  for (const file of version.files)
    await copyFile(deps.absolutePath(file), join(target, basename(file)))
  return { saved: true }
}
