import { formatSize } from './storage-view'
import type { FreeSpaceAsk } from '../components/ClearHistoryDialog'

const videos = (n: number): string => `${String(n)} video${n === 1 ? '' : 's'}`

/** The confirmation for moving the selected videos to the trash. `run` does the work. */
export function trashAsk(count: number, bytes: number, run: () => Promise<unknown>): FreeSpaceAsk {
  return {
    title: `Move ${videos(count)} to the trash`,
    summary: `${videos(count)}, ${formatSize(bytes)} in all`,
    note: 'They stay in the trash for 14 days and can be restored from there. Nothing is deleted yet.',
    confirmLabel: 'Move to trash',
    run,
  }
}
