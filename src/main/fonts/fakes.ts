import type { FontCandidate } from '@shared/fonts'
import type { FontLibrary } from './library'

/** An in-memory font library for tests; `files` holds what was added. */
export function fakeLibrary(start: FontCandidate[] = []): FontLibrary & { files: FontCandidate[] } {
  const files = [...start]
  const same = (a: string, b: string): boolean => a.toLowerCase() === b.toLowerCase()
  return {
    files,
    list: async () => [...files],
    find: async (family) => files.find((f) => same(f.family, family)),
    add: async ({ family }) => {
      const found = files.find((f) => same(f.family, family))
      if (found) return found
      const added: FontCandidate = {
        id: `el-${String(files.length + 1)}`,
        family,
        origin: 'catalogue',
      }
      files.push(added)
      return added
    },
  }
}
