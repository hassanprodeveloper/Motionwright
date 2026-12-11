import { lstat, readdir, stat } from 'node:fs/promises'
import { join } from 'node:path'

/** True when something (file, folder or link) is at `path`. */
export const exists = (path: string): Promise<boolean> =>
  lstat(path).then(
    () => true,
    () => false,
  )

/** True when the error is "missing" (ENOENT), so callers can ignore only that one. */
export const isMissing = (error: unknown): boolean =>
  typeof error === 'object' && error !== null && 'code' in error && error.code === 'ENOENT'

/** Bytes of a file or a folder tree; symlinks are not followed; unreadable parts count as 0. */
export async function sizeOf(path: string): Promise<number> {
  const s = await lstat(path).catch(() => undefined)
  if (!s) return 0
  if (s.isFile()) return s.size
  if (!s.isDirectory()) return 0
  const names = await readdir(path).catch((): string[] => [])
  const sizes = await Promise.all(names.map((n) => sizeOf(join(path, n))))
  return sizes.reduce((a, b) => a + b, 0)
}

/** True when `path` is a folder. */
export const isDir = (path: string): Promise<boolean> =>
  stat(path).then(
    (s) => s.isDirectory(),
    () => false,
  )
