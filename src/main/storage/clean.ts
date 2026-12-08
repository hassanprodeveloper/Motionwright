import { rm } from 'node:fs/promises'
import { join } from 'node:path'
import { dirSize } from './usage'
import type { StorageFs } from './fs'

type Deps = {
  /** The generations folder. */
  root: string
  fs: StorageFs
  ids: () => Promise<string[]>
  /** The same busy check roll back uses: a turn or a render runs. */
  isBusy: (id: string) => boolean
  /** True when the current version is final, so its intermediate audio is no longer needed. */
  isFinal: (id: string) => Promise<boolean>
  remove?: (path: string) => Promise<void>
}

type Target = { path: string; bytes: number }

/** Files that can be rebuilt: thumbnails, leftover render folders and the audio work of finished generations. */
export function createCacheCleaner({ root, fs, ids, isBusy, isFinal, remove }: Deps) {
  const drop = remove ?? ((path: string) => rm(path, { recursive: true, force: true }))

  const targetsOf = async (id: string): Promise<Target[]> => {
    const base = join(root, id)
    const targets: Target[] = []
    const folders = [join(base, '.render')]
    if (await isFinal(id)) folders.push(join(base, 'audio-work'))
    for (const path of folders) {
      const { bytes } = await dirSize(fs, path)
      if (bytes > 0) targets.push({ path, bytes })
    }
    const versions = await fs.list(join(base, 'versions')).catch(() => [])
    for (const v of versions) {
      if (v.kind !== 'dir') continue
      const files = await fs.list(join(base, 'versions', v.name)).catch(() => [])
      const thumb = files.find((f) => f.kind === 'file' && f.name === 'thumb.jpg')
      if (thumb)
        targets.push({ path: join(base, 'versions', v.name, 'thumb.jpg'), bytes: thumb.size })
    }
    return targets
  }

  return {
    /** With `dryRun` it only measures. Busy generations are skipped. */
    clear: async ({ dryRun }: { dryRun: boolean }): Promise<{ bytes: number }> => {
      let bytes = 0
      for (const id of await ids()) {
        if (isBusy(id)) continue
        for (const target of await targetsOf(id)) {
          if (!dryRun) await drop(target.path)
          bytes += target.bytes
        }
      }
      return { bytes }
    },
  }
}
