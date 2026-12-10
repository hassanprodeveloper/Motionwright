import { todo } from '../assets/pending'

/** `<data>/sessions/<sessionId>/outputs/<outputId>` (ADR 0023). Ids must be UUIDs. */
export const outputDir = (dataDir: string, sessionId: string, outputId: string): string =>
  todo('outputDir', dataDir, sessionId, outputId)

/**
 * The absolute path of `relative` inside `base`. Throws a plain error for anything that could leave it:
 * empty, absolute, drive letters, backslashes, `.` or `..` segments, NUL. Does not touch the disk; callers
 * that read files also compare real paths (symlinks) before serving.
 */
export const insideFolder = (base: string, relative: string): string =>
  todo('insideFolder', base, relative)

/** A file name that is valid on every platform: unsafe characters become one dash (kept from gallery/export). */
export const safeFileName = (title: string, fallback = 'output'): string =>
  todo('safeFileName', title, fallback)
