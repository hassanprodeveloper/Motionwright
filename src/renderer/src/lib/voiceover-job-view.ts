import type { MessageBlock } from '@shared/blocks'

export type VoiceoverBlockData = Extract<MessageBlock, { type: 'voiceover' }>

const ACTIVE = new Set(['queued', 'running'])
export const isVoiceoverActive = (b: VoiceoverBlockData): boolean => ACTIVE.has(b.state)

/** "9 s", "1 min 12 s". */
export function duration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds))
  if (s < 60) return `${s} s`
  return s % 60 === 0 ? `${s / 60} min` : `${Math.floor(s / 60)} min ${s % 60} s`
}

export type VoiceoverView = {
  title: string
  /** "7 of 22 lines". */
  progress: string
  /** Elapsed and rough time left, when known. */
  timing: string
  /** The honest explanation when this computer is slow, or what went wrong. */
  note?: string
  /** 0 to 100, absent while there is nothing to measure (queued, or finishing). */
  percent?: number
  isIndeterminate: boolean
  canCancel: boolean
}

/** What the voiceover card shows. `now` is only used while the job runs, so elapsed time counts up. */
export function voiceoverView(b: VoiceoverBlockData, now: number): VoiceoverView {
  const active = isVoiceoverActive(b)
  const lines = `${b.done} of ${b.total} lines`
  const elapsed =
    b.startedAt === undefined ? undefined : (active ? now : (b.endedAt ?? now)) - b.startedAt
  const parts: string[] = []
  if (elapsed !== undefined && b.state !== 'queued')
    parts.push(`${duration(elapsed / 1000)} elapsed`)
  if (b.state === 'running' && b.phase !== 'finishing' && b.etaSeconds !== undefined)
    parts.push(`about ${duration(b.etaSeconds)} left`)
  const speaking = b.phase !== 'finishing'
  return {
    title:
      b.state === 'queued'
        ? 'Voiceover waiting'
        : b.state === 'done'
          ? 'Voiceover ready'
          : b.state === 'running' && !speaking
            ? 'Voiceover: adding captions and mixing'
            : `Voiceover ${b.done} of ${b.total} lines`,
    progress: lines,
    timing: parts.join(' · '),
    ...(b.note && b.state !== 'done' && b.state !== 'cancelled' ? { note: b.note } : {}),
    ...(b.state === 'done'
      ? { percent: 100 }
      : b.state === 'running' && speaking && b.total > 0
        ? { percent: Math.round((b.done / b.total) * 100) }
        : {}),
    isIndeterminate: b.state === 'queued' || (b.state === 'running' && !speaking),
    canCancel: active,
  }
}
