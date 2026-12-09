import type { StorageCategory } from '@shared/storage'

/** The generation folder a path (relative to the user-data folder, as segments) belongs to. */
export function generationOf(segments: readonly string[]): string | undefined {
  return segments[0] === 'data' && segments[1] === 'generations' ? segments[2] : undefined
}

/** The module a path under `tools/` belongs to. `state.json` and `_downloads` belong to none. */
export function moduleOf(segments: readonly string[]): string | undefined {
  const id = segments[1]
  if (segments[0] !== 'tools' || !id || id === 'state.json' || id.startsWith('_')) return undefined
  return id
}

const WORK = new Set(['.render', 'work', 'audio-work'])

/**
 * Maps a path relative to the user-data folder to what it is counted as. `currentOf` gives a generation's
 * current version id (the highest number); that version is "outputs", every other one is "history".
 */
export function classify(
  segments: readonly string[],
  currentOf: (generationId: string) => string | undefined,
): StorageCategory {
  if (moduleOf(segments)) return 'modules'
  if (segments[0] !== 'data') return 'other'
  if (segments[1] === 'libraries') return 'libraries'
  if (segments[1] === 'trash') return 'trash'
  const generation = generationOf(segments)
  if (!generation) return 'other'
  const area = segments[3]
  if (area === '.trash') return 'trash'
  // Images the user sent are the generation's own content: counted with outputs, never auto-cleaned (spec 026).
  if (area === 'attachments') return 'outputs'
  if (area && WORK.has(area)) return 'working'
  if (area === 'versions' && segments[4]) {
    if (segments[5] === 'thumb.jpg') return 'working'
    return segments[4] === currentOf(generation) ? 'outputs' : 'history'
  }
  return 'other'
}
