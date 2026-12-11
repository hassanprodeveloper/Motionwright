import { lstat, readdir } from 'node:fs/promises'
import { join } from 'node:path'

export type DirEntry = {
  name: string
  kind: 'file' | 'dir' | 'link' | 'other'
  size: number
  /** Device and inode: a file reachable twice (hard link) is counted once. */
  id: string
}

/** The one file-system call the size walker needs, so tests can use an in-memory tree. */
export type StorageFs = {
  /** Lists a folder. Rejects with `code: 'ENOENT'` when it is missing, with any other error when unreadable. */
  list: (path: string) => Promise<DirEntry[]>
}

export const realFs: StorageFs = {
  list: async (path) => {
    const names = await readdir(path, { withFileTypes: true })
    return Promise.all(
      names.map(async (e): Promise<DirEntry> => {
        const kind = e.isSymbolicLink()
          ? 'link'
          : e.isDirectory()
            ? 'dir'
            : e.isFile()
              ? 'file'
              : 'other'
        if (kind !== 'file') return { name: e.name, kind, size: 0, id: '' }
        const s = await lstat(join(path, e.name)).catch(() => undefined)
        return { name: e.name, kind, size: s?.size ?? 0, id: s ? `${s.dev}:${s.ino}` : '' }
      }),
    )
  },
}

export const isMissing = (error: unknown): boolean =>
  typeof error === 'object' && error !== null && 'code' in error && error.code === 'ENOENT'
