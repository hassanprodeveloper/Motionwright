import { readdir, rm, stat } from 'node:fs/promises'
import { join } from 'node:path'

const DAY_MS = 86_400_000

type Deps = {
  /** The generations folder. */
  root: string
  now: () => Date
  isBusy: (generationId: string) => boolean
}

/**
 * Removes render temp folders (`<generation>/.render/<job>`) not touched for a day, left behind by a render
 * that failed or an app that closed mid-render (spec 016). Busy generations are skipped.
 */
export async function sweepStaleRenders({ root, now, isBusy }: Deps): Promise<{ count: number }> {
  let count = 0
  for (const id of await readdir(root).catch(() => [] as string[])) {
    if (isBusy(id)) continue
    const base = join(root, id, '.render')
    for (const job of await readdir(base).catch(() => [] as string[])) {
      const info = await stat(join(base, job)).catch(() => undefined)
      if (!info || now().getTime() - info.mtimeMs < DAY_MS) continue
      await rm(join(base, job), { recursive: true, force: true })
      count += 1
    }
  }
  return { count }
}
