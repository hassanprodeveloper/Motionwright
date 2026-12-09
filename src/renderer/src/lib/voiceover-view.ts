import type { RefreshOutcome } from '@shared/voiceover'

export type ItemState =
  | { kind: 'idle' }
  | { kind: 'running' }
  | { kind: 'done'; versionId: string; final: boolean }
  | { kind: 'skipped'; reason: string }
  | { kind: 'failed'; error: string }

export const toState = (o: RefreshOutcome): ItemState =>
  o.state === 'done'
    ? { kind: 'done', versionId: o.versionId, final: o.final }
    : o.state === 'skipped'
      ? { kind: 'skipped', reason: o.reason }
      : { kind: 'failed', error: o.error }

export function itemLabel(s: ItemState): string {
  switch (s.kind) {
    case 'idle':
      return 'Ready'
    case 'running':
      return 'Re-voicing'
    case 'done':
      return s.final ? `New version ${s.versionId} (draft and final)` : `New draft ${s.versionId}`
    case 'skipped':
      return `Skipped: ${s.reason}`
    case 'failed':
      return `Failed: ${s.error}`
  }
}

/** Progress over `ids`: finished means done or failed (a skipped or untouched video is not part of the run). */
export function progressOf(ids: readonly string[], states: Record<string, ItemState>) {
  const kinds = ids.map((id) => states[id]?.kind ?? 'idle')
  const failed = kinds.filter((k) => k === 'failed').length
  const finished = kinds.filter((k) => k === 'done').length + failed
  return {
    total: ids.length,
    finished,
    failed,
    percent: ids.length === 0 ? 0 : Math.round((finished / ids.length) * 100),
  }
}
