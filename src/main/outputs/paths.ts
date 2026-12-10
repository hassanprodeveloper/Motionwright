import { join } from 'node:path'
import { z } from 'zod'

const Uuid = z.uuid()

/** `<data>/sessions/<sessionId>/outputs/<outputId>` (ADR 0023). Ids must be UUIDs. */
export const outputDir = (dataDir: string, sessionId: string, outputId: string): string => {
  if (!Uuid.safeParse(sessionId).success || !Uuid.safeParse(outputId).success)
    throw new Error('This output does not exist.')
  return join(dataDir, 'sessions', sessionId, 'outputs', outputId)
}

/**
 * The absolute path of `relative` inside `base`. Throws a plain error for anything that could leave it:
 * empty, absolute, drive letters, backslashes, `.` or `..` segments, NUL. Does not touch the disk; callers
 * that read files also compare real paths (symlinks) before serving.
 */
export const insideFolder = (base: string, relative: string): string => {
  const bad =
    relative === '' ||
    relative.startsWith('/') ||
    /^[a-zA-Z]:/.test(relative) ||
    relative.includes('\\') ||
    relative.includes('\0') ||
    relative.split('/').some((s) => s === '' || s === '.' || s === '..')
  if (bad) throw new Error(`"${relative}" is not a file of this output.`)
  return join(base, ...relative.split('/'))
}

// eslint-disable-next-line no-control-regex
const UNSAFE = /[\\/:*?"<>|\u0000-\u001f]/g

/** A file name that is valid on every platform: unsafe characters become one dash (kept from gallery/export). */
export const safeFileName = (title: string, fallback = 'output'): string =>
  title.replace(UNSAFE, '-').replace(/-{2,}/g, '-').replace(/^-|-$/g, '').trim() || fallback
