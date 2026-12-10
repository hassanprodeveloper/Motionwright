import type { Output, VersionId } from '@shared/outputs'
import { todo } from '../assets/pending'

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
export const exportOutput = (
  deps: ExportDeps,
  output: Output,
  versionId?: VersionId,
): Promise<{ saved: boolean }> => todo('exportOutput', deps, output, versionId)
